import {diffusionPolicyCode,nerfCode} from './vision-recipes.js';
// The exported implementation reflects the current controls of the baseline modules.
export function estimatorCode(id, v, preprocess=[]) {
  const bool=value=>value?'True':'False';
  const quoted=s=>JSON.stringify(s);
  let module, name, args, scale=false, method='predict';
  switch(id){
    case 'nerf': return nerfCode(v);
    case 'diffusion-policy': return diffusionPolicyCode(v);
    case 'random-forest':
      module='ensemble';name='RandomForestClassifier';
      args=`n_estimators=${v[2]}, bootstrap=${bool(v[0]==='有放回')}, max_features=${({'平方根':'"sqrt"','log2':'"log2"','全部':'None'})[v[1]]}, random_state=0`;
      if(v[3]==='类别概率')method='predict_proba';break;
    case 'extra-trees':
      module='ensemble';name='ExtraTreesClassifier';
      args=`n_estimators=${v[3]}, max_features=${({'平方根':'"sqrt"','log2':'"log2"','全部':'None'})[v[0]]}, min_samples_leaf=${v[1]}, criterion=${quoted(v[2].toLowerCase())}, random_state=0`;break;
    case 'decision-tree':
      module='tree';name='DecisionTreeClassifier';
      args=`criterion=${quoted(v[0].toLowerCase())}, splitter="${v[1]==='最佳'?'best':'random'}", max_depth=${v[2]==='无限制'?'None':v[2]}, min_samples_leaf=${v[3]}, random_state=0`;break;
    case 'svm':
      module='svm';name='SVC';
      args=`kernel="${({'RBF':'rbf','线性':'linear','多项式':'poly'})[v[0]]}", C=${v[1]}, tol=${v[2]}, decision_function_shape="${v[3]==='一对一'?'ovo':'ovr'}"`;method='decision_function';break;
    case 'kmeans':
      module='cluster';name='KMeans';
      args=`n_clusters=${v[1]}, init="${v[0]==='随机'?'random':'k-means++'}", n_init=${v[2]}, max_iter=${v[3]}, random_state=0`;break;
    case 'gmm':
      module='mixture';name='GaussianMixture';
      args=`n_components=${v[0]}, covariance_type="${({'完整':'full','对角':'diag','球形':'spherical'})[v[1]]}", max_iter=${v[2]}, random_state=0`;
      if(v[3]==='后验概率')method='predict_proba';break;
    case 'pca':
      module='decomposition';name='PCA';scale=v[0]==='标准化';method='transform';
      args=`n_components=${v[2]}, svd_solver="${v[1]==='完整 SVD'?'full':'randomized'}", whiten=${bool(v[3]==='开启')}, random_state=0`;break;
    case 'ridge':
      module='linear_model';name='Ridge';scale=v[0]==='标准化';
      args=`alpha=${v[1]}, solver="${({'自动':'auto','SVD':'svd','Cholesky':'cholesky'})[v[2]]}", fit_intercept=${bool(v[3]==='拟合偏置')}`;break;
    case 'lasso':
      module='linear_model';name='Lasso';scale=v[0]==='标准化';
      args=`alpha=${v[1]}, selection="${v[2]==='循环'?'cyclic':'random'}", fit_intercept=${bool(v[3]==='拟合偏置')}, random_state=0`;break;
    case 'elastic-net':
      module='linear_model';name='ElasticNet';scale=v[0]==='标准化';
      args=`alpha=${v[2]}, l1_ratio=${v[1]}, fit_intercept=${bool(v[3]==='拟合偏置')}, random_state=0`;break;
    case 'isolation-forest':
      module='ensemble';name='IsolationForest';
      args=`max_samples=${v[0]}, max_features=${Number(v[1]).toFixed(2)}, n_estimators=${v[2]}, contamination=${v[3]==='自动'?'"auto"':v[3]}, random_state=0`;break;
    case 'q-learning':
    case 'sarsa':
      return `import numpy as np


class Agent:
    def __init__(self, n_states, n_actions, seed=0):
        self.q = np.full((n_states, n_actions), ${id==='q-learning'?v[1]:'0'}, dtype=float)
        self.rng = np.random.default_rng(seed)

    def act(self, state):
        if self.rng.random() < ${v[2]}:
            return int(self.rng.integers(self.q.shape[1]))
        return int(np.argmax(self.q[state]))

    def update(self, state, action, reward, next_state, done${id==='sarsa'?', next_action=None':''}):
${id==='sarsa'?'        if not done and next_action is None:\n            raise ValueError("Pass the actual next action chosen by this policy")\n':''}        future = 0.0 if done else ${id==='sarsa'?'self.q[next_state, next_action]':'self.q[next_state].max()'}
        target = reward${id==='sarsa'?' * '+v[1]:''} + ${v[3]} * future
        self.q[state, action] += ${v[0]} * (target - self.q[state, action])
`;
    default:return '';
  }
  const model=`${name}(${args})`;
  if(preprocess.length){
    const transforms=[],imports=new Set(['from sklearn.pipeline import make_pipeline']);
    for(const {key,value} of preprocess){
      if(key==='std/standard'){imports.add('from sklearn.preprocessing import StandardScaler');transforms.push(`StandardScaler(with_std=${bool(value==='中心化与缩放')})`);}
      else if(key==='std/minmax'){imports.add('from sklearn.preprocessing import MinMaxScaler');transforms.push(`MinMaxScaler(feature_range=${value==='0 到 1'?'(0, 1)':'(-1, 1)'})`);}
      else if(key==='std/pca'){imports.add('from sklearn.decomposition import PCA');transforms.push(`PCA(n_components=${parseInt(value,10)/100}, svd_solver="full")`);}
      else return '';
    }
    if(scale){imports.add('from sklearn.preprocessing import StandardScaler');transforms.push('StandardScaler()');}
    transforms.push(model);imports.add(`from sklearn.${module} import ${name}`);
    return [...imports].sort().join('\n')+'\n\n\ndef build_model():\n    return make_pipeline(\n        '+transforms.join(',\n        ')+',\n    )\n\n\ndef read_output(fitted_model, X):\n    return fitted_model.'+method+'(X)\n';
  }
  return `from sklearn.${module} import ${name}
${scale?'from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\n':''}

def build_model():
    return ${scale?'make_pipeline(StandardScaler(), '+model+')':model}


def read_output(fitted_model, X):
    return fitted_model.${method}(X)
`;
}
