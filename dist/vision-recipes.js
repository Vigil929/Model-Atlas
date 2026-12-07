import {analyze,example,networkDefinition} from './cnn.js';

export function diffusionPolicyCode(settings){
  const [backbone,steps,executed]=settings;
  const vision=example(({'ResNet-18':'resnet','小型 CNN':'cnn','ViT':'vit'})[backbone]);
  vision.layers.at(-1).out=64;
  return `"""Compact Diffusion Policy experiment with a learned visual encoder.
Images: [batch, 2, 3, 32, 32]. Training targets: [batch, 16, action_dim].
Normalize actions using demonstration statistics before training.
At deployment, execute the returned prefix, observe again and replan.
"""
import torch
from torch import nn

${networkDefinition(analyze(vision),'build_vision_encoder')}


class DiffusionPolicy(nn.Module):
    def __init__(self, action_dim):
        super().__init__()
        self.action_dim = action_dim
        self.horizon = 16
        self.visual = build_vision_encoder()
        self.time = nn.Embedding(${steps}, 32)
        width = self.horizon * action_dim
        self.denoiser = nn.Sequential(nn.Linear(width + 128 + 32, 256), nn.SiLU(),
                                      nn.Linear(256, 256), nn.SiLU(), nn.Linear(256, width))
        # Squared-cosine schedule for the selected diffusion step count.
        t = torch.linspace(0, 1, ${steps} + 1)
        cumulative = torch.cos((t + 0.008) / 1.008 * torch.pi / 2).square()
        beta = (1 - cumulative[1:] / cumulative[:-1]).clamp(max=0.999)
        self.register_buffer("beta", beta)
        self.register_buffer("alpha_bar", (1 - beta).cumprod(0))

    def encode(self, images):
        return self.visual(images.flatten(0, 1)).reshape(images.size(0), 128)

    def predict_noise(self, obs, noisy_actions, t):
        features = torch.cat([obs, noisy_actions.flatten(1), self.time(t)], dim=-1)
        return self.denoiser(features).reshape_as(noisy_actions)

    def training_loss(self, images, actions):
        t = torch.randint(len(self.beta), (len(actions),), device=actions.device)
        noise = torch.randn_like(actions)
        weight = self.alpha_bar[t, None, None]
        noisy = weight.sqrt() * actions + (1 - weight).sqrt() * noise
        return nn.functional.mse_loss(self.predict_noise(self.encode(images), noisy, t), noise)

    @torch.no_grad()
    def act(self, images):
        # Call model.eval() for deployment.
        obs = self.encode(images)
        x = obs.new_empty((len(obs), self.horizon, self.action_dim)).normal_()
        for i in reversed(range(len(self.beta))):
            t = torch.full((len(x),), i, dtype=torch.long, device=x.device)
            beta, abar = self.beta[i], self.alpha_bar[i]
            eps = self.predict_noise(obs, x, t)
            x = (x - beta * eps / (1 - abar).sqrt()) / (1 - beta).sqrt()
            if i:
                variance = beta * (1 - self.alpha_bar[i-1]) / (1 - abar)
                x = x + variance.sqrt() * torch.randn_like(x)
        return x[:, :${executed}]
`;
}

export function nerfCode([coarse,bands,fine]){
  return `"""Small NeRF teaching model. Supply calibrated ray origins and directions
[ray_count, 3] and per-ray target RGB. Distances below use unit ray directions.
Fit both returned RGB images to targets before evaluating held-out views.
"""
import torch
from torch import nn
from torch.nn import functional as F


def encode(x, bands):
    frequencies = 2.0 ** torch.arange(bands, device=x.device, dtype=x.dtype)
    angles = x[..., None] * frequencies
    return torch.cat([x, angles.sin().flatten(-2), angles.cos().flatten(-2)], dim=-1)


class Field(nn.Module):
    def __init__(self):
        super().__init__()
        self.trunk = nn.Sequential(nn.Linear(3 * (1 + 2 * ${bands}), 64), nn.ReLU(),
                                   nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, 64), nn.ReLU())
        self.density = nn.Linear(64, 1)
        self.color = nn.Sequential(nn.Linear(64 + 27, 32), nn.ReLU(), nn.Linear(32, 3), nn.Sigmoid())

    def forward(self, xyz, direction):
        h = self.trunk(encode(xyz, ${bands}))
        return F.softplus(self.density(h).squeeze(-1)), self.color(torch.cat([h, encode(direction, 4)], -1))


def integrate(field, origins, directions, depths, far):
    rays = directions[:, None, :].expand(-1, depths.size(1), -1)
    density, rgb = field(origins[:, None, :] + rays * depths[..., None], rays)
    delta = torch.diff(depths, dim=-1, append=torch.full_like(depths[:, :1], far))
    alpha = 1 - torch.exp(-density * delta)
    trans = torch.cumprod(torch.cat([torch.ones_like(alpha[:, :1]), 1 - alpha + 1e-10], -1), -1)
    weights = alpha * trans[:, :-1]
    return (weights[..., None] * rgb).sum(-2), weights


class NeRF(nn.Module):
    def __init__(self):
        super().__init__()
        self.coarse, self.fine = Field(), Field()

    def forward(self, origins, directions, near=0.1, far=2.0):
        directions = F.normalize(directions, dim=-1)
        edges = torch.linspace(near, far, ${coarse}+1, device=origins.device, dtype=origins.dtype)
        fraction = torch.rand_like(origins[:, :1].expand(-1, ${coarse})) if self.training else 0.5
        depths = (edges[:-1] + fraction * edges.diff()).expand(len(origins), -1)
        coarse_rgb, weights = integrate(self.coarse, origins, directions, depths, far)
        probabilities = weights.detach() + 1e-5
        cdf = torch.cat([torch.zeros_like(weights[:, :1]),
                         (probabilities / probabilities.sum(-1, keepdim=True)).cumsum(-1)], -1)
        if self.training:
            u = torch.rand(len(origins), ${fine}, device=origins.device, dtype=origins.dtype)
        else:
            u = ((torch.arange(${fine}, device=origins.device, dtype=origins.dtype) + 0.5) / ${fine}).expand(len(origins), -1)
        idx = (torch.searchsorted(cdf.contiguous(), u.contiguous(), right=True) - 1).clamp(0, ${coarse}-1)
        lower, upper = cdf.gather(1, idx), cdf.gather(1, idx+1)
        new_depths = edges[idx] + edges.diff()[idx] * (u-lower) / (upper-lower).clamp_min(1e-8)
        dense = torch.cat([depths, new_depths], -1).sort(-1).values
        fine_rgb, _ = integrate(self.fine, origins, directions, dense, far)
        return coarse_rgb, fine_rgb
`;
}
