# How to Control: 控制算法开发指南

本指南将帮助您为轮腿机器人仿真平台开发自定义控制算法。

## 目录

1. [控制器架构](#控制器架构)
2. [创建基础控制器](#创建基础控制器)
3. [实现控制逻辑](#实现控制逻辑)
4. [注册控制器](#注册控制器)
5. [测试控制器](#测试控制器)
6. [高级主题](#高级主题)
7. [最佳实践](#最佳实践)
8. [示例控制器](#示例控制器)

## 控制器架构

所有控制器都必须继承自 `BaseController` 抽象基类，该基类定义了标准的控制器接口。

### BaseController 接口

```python
class BaseController(ABC):
    def __init__(self, control_mode: str = 'torque'):
        """
        初始化控制器
        
        Args:
            control_mode: 控制模式 ('position', 'velocity', 或 'torque')
        """
        pass
    
    def update(self, joint_states: Dict, dt: float):
        """
        更新控制器（每 60Hz 调用一次）
        
        Args:
            joint_states: 关节状态字典
                - 'positions': 关节位置列表
                - 'velocities': 关节速度列表
                - 'torques': 关节力矩列表
                - 'indices': 关节索引列表
            dt: 时间步长（1/60 秒）
        """
        pass
    
    def reset(self):
        """重置控制器状态"""
        pass
```

## 创建基础控制器

### 步骤 1：创建控制器文件

在 `backend/controllers/` 目录下创建新的控制器文件，例如 `my_controller.py`：

```python
from typing import Dict, List
import numpy as np
from .base import BaseController

class MyController(BaseController):
    """
    我的自定义控制器
    
    这是一个简单的 PD 控制器示例
    """
    
    def __init__(self, kp: float = 10.0, kd: float = 1.0):
        """
        初始化控制器
        
        Args:
            kp: 比例增益
            kd: 微分增益
        """
        super().__init__(control_mode='torque')
        self.name = 'My Controller'
        self.kp = kp
        self.kd = kd
        
        # 目标位置
        self.target_positions = None
    
    def update(self, joint_states: Dict, dt: float):
        """更新控制器"""
        if not self.enabled or self.robot_id is None:
            return
        
        # 获取当前关节状态
        positions = joint_states['positions']
        velocities = joint_states['velocities']
        num_joints = len(positions)
        
        # 初始化目标位置（第一次运行时）
        if self.target_positions is None:
            self.target_positions = positions.copy()
        
        # 计算控制输出
        torques = self._compute_control(positions, velocities)
        
        # 应用控制
        self.apply_torque_control(torques)
    
    def _compute_control(self, positions: List[float], 
                         velocities: List[float]) -> List[float]:
        """
        计算控制输出
        
        Args:
            positions: 当前关节位置
            velocities: 当前关节速度
        
        Returns:
            控制力矩列表
        """
        torques = []
        
        for i in range(len(positions)):
            # PD 控制律
            error = self.target_positions[i] - positions[i]
            error_dot = -velocities[i]
            
            torque = self.kp * error + self.kd * error_dot
            torques.append(torque)
        
        return torques
    
    def reset(self):
        """重置控制器状态"""
        self.target_positions = None
```

### 步骤 2：注册控制器

在 `backend/controllers/__init__.py` 中注册控制器：

```python
from .my_controller import MyController

# 添加到 CONTROLLER_REGISTRY
CONTROLLER_REGISTRY['my_controller'] = MyController

# 添加到 __all__
__all__ = [
    'BaseController',
    'ZeroController',
    'GravityCompensationController',
    'MyController',  # 新增
]
```

## 实现控制逻辑

### 获取关节状态

`joint_states` 字典包含以下信息：

```python
joint_states = {
    'positions': [q1, q2, q3, ...],      # 关节位置（弧度）
    'velocities': [dq1, dq2, dq3, ...],  # 关节速度（弧度/秒）
    'torques': [tau1, tau2, tau3, ...],  # 关节力矩（牛顿·米）
    'indices': [0, 1, 2, ...]            # 关节索引
}
```

### 应用控制

基类提供了三种控制模式：

#### 1. 位置控制

```python
def update(self, joint_states: Dict, dt: float):
    positions = [0.5, 0.0, -0.5, ...]  # 目标位置
    forces = [30.0] * len(positions)   # 最大力矩
    
    self.apply_position_control(positions, forces)
```

#### 2. 速度控制

```python
def update(self, joint_states: Dict, dt: float):
    velocities = [1.0, 0.0, -1.0, ...]  # 目标速度
    forces = [30.0] * len(velocities)   # 最大力矩
    
    self.apply_velocity_control(velocities, forces)
```

#### 3. 力矩控制

```python
def update(self, joint_states: Dict, dt: float):
    torques = [10.0, 5.0, -10.0, ...]  # 直接施加力矩
    
    self.apply_torque_control(torques)
```

## 注册控制器

有两种方式注册控制器：

### 方式 1：静态注册（推荐）

在 `__init__.py` 中注册：

```python
CONTROLLER_REGISTRY['my_controller'] = MyController
```

### 方式 2：动态注册

在运行时注册：

```python
from controllers import register_controller, MyController

register_controller('my_controller', MyController)
```

## 测试控制器

### 本地测试

1. 启动后端服务器：
```bash
cd backend
python main.py
```

2. 启动前端：
```bash
cd frontend
npm run dev
```

3. 在浏览器中打开 `http://localhost:3000`

4. 在控制面板中选择你的控制器

### 单元测试

创建测试文件 `tests/test_my_controller.py`：

```python
import unittest
import numpy as np
from controllers.my_controller import MyController

class TestMyController(unittest.TestCase):
    def setUp(self):
        self.controller = MyController(kp=10.0, kd=1.0)
        self.controller.set_robot_id(0)
        self.controller.set_joint_indices({
            'joint1': 0,
            'joint2': 1,
            'joint3': 2
        })
    
    def test_initialization(self):
        self.assertIsNotNone(self.controller)
        self.assertEqual(self.controller.kp, 10.0)
        self.assertEqual(self.controller.kd, 1.0)
    
    def test_compute_control(self):
        positions = [0.0, 0.0, 0.0]
        velocities = [0.0, 0.0, 0.0]
        
        torques = self.controller._compute_control(positions, velocities)
        
        self.assertEqual(len(torques), 3)
        # 当位置和速度都为 0 时，力矩应该为 0
        for torque in torques:
            self.assertAlmostEqual(torque, 0.0, places=5)
    
    def test_reset(self):
        self.controller.target_positions = [1.0, 2.0, 3.0]
        self.controller.reset()
        self.assertIsNone(self.controller.target_positions)

if __name__ == '__main__':
    unittest.main()
```

运行测试：
```bash
python -m pytest tests/test_my_controller.py
```

## 高级主题

### 状态机控制

```python
class StateMachineController(BaseController):
    def __init__(self):
        super().__init__(control_mode='torque')
        self.state = 'idle'
        self.timer = 0
    
    def update(self, joint_states: Dict, dt: float):
        # 状态机逻辑
        if self.state == 'idle':
            self._idle_state(joint_states)
        elif self.state == 'walking':
            self._walking_state(joint_states, dt)
        elif self.state == 'standing':
            self._standing_state(joint_states)
    
    def _idle_state(self, joint_states: Dict):
        # 空闲状态逻辑
        pass
    
    def _walking_state(self, joint_states: Dict, dt: float):
        # 行走状态逻辑
        self.timer += dt
        if self.timer > 2.0:
            self.state = 'standing'
            self.timer = 0
    
    def _standing_state(self, joint_states: Dict):
        # 站立状态逻辑
        pass
```

### 参考轨迹跟踪

```python
class TrajectoryTrackingController(BaseController):
    def __init__(self):
        super().__init__(control_mode='torque')
        self.trajectory = self._generate_trajectory()
        self.trajectory_index = 0
    
    def _generate_trajectory(self):
        """生成参考轨迹"""
        t = np.linspace(0, 10, 600)  # 10秒，60Hz
        trajectory = []
        
        for time_step in t:
            # 生成正弦波轨迹
            q1 = 0.5 * np.sin(2 * np.pi * 0.5 * time_step)
            q2 = 0.3 * np.sin(2 * np.pi * 0.3 * time_step)
            trajectory.append([q1, q2])
        
        return trajectory
    
    def update(self, joint_states: Dict, dt: float):
        if self.trajectory_index < len(self.trajectory):
            target = self.trajectory[self.trajectory_index]
            
            # 跟踪轨迹
            positions = joint_states['positions']
            velocities = joint_states['velocities']
            
            # 计算控制输出
            torques = self._compute_tracking_control(
                positions, velocities, target
            )
            
            self.apply_torque_control(torques)
            
            self.trajectory_index += 1
```

### 自适应控制

```python
class AdaptiveController(BaseController):
    def __init__(self):
        super().__init__(control_mode='torque')
        self.adaptive_gain = 1.0
        self.error_history = []
    
    def update(self, joint_states: Dict, dt: float):
        positions = joint_states['positions']
        velocities = joint_states['velocities']
        
        # 计算误差
        errors = [self.target_positions[i] - positions[i] 
                 for i in range(len(positions))]
        
        # 更新自适应增益
        self.error_history.append(np.linalg.norm(errors))
        if len(self.error_history) > 100:
            self.error_history.pop(0)
        
        avg_error = np.mean(self.error_history)
        if avg_error > 0.1:
            self.adaptive_gain *= 1.01  # 增加增益
        elif avg_error < 0.01:
            self.adaptive_gain *= 0.99  # 减少增益
        
        # 使用自适应增益计算控制
        torques = self._compute_control(positions, velocities)
        torques = [t * self.adaptive_gain for t in torques]
        
        self.apply_torque_control(torques)
```

## 最佳实践

### 1. 性能优化

- 避免在 `update()` 中进行大量计算
- 使用 NumPy 向量化操作
- 预计算和缓存常量

```python
# 不好
for i in range(1000):
    result += expensive_computation(i)

# 好
results = vectorized_computation(np.arange(1000))
result = np.sum(results)
```

### 2. 错误处理

```python
def update(self, joint_states: Dict, dt: float):
    try:
        # 控制逻辑
        pass
    except Exception as e:
        print(f"Controller error: {e}")
        # 应用安全控制（如零力矩）
        self.apply_torque_control([0.0] * self.num_joints)
```

### 3. 参数化

```python
class ConfigurableController(BaseController):
    def __init__(self, config: Dict):
        super().__init__(control_mode='torque')
        
        # 从配置加载参数
        self.kp = config.get('kp', 10.0)
        self.kd = config.get('kd', 1.0)
        self.max_torque = config.get('max_torque', 30.0)
```

### 4. 日志记录

```python
import logging

class LoggingController(BaseController):
    def __init__(self):
        super().__init__(control_mode='torque')
        self.logger = logging.getLogger(__name__)
    
    def update(self, joint_states: Dict, dt: float):
        self.logger.debug(f"Joint positions: {joint_states['positions']}")
        # 控制逻辑
```

### 5. 单元测试

为每个控制器编写单元测试，确保：
- 初始化正确
- 控制输出合理
- 边界条件处理正确
- 重置功能正常

## 示例控制器

### PD 控制器

```python
class PDController(BaseController):
    """比例-微分控制器"""
    
    def __init__(self, kp: float = 10.0, kd: float = 1.0):
        super().__init__(control_mode='torque')
        self.kp = kp
        self.kd = kd
        self.target_positions = None
    
    def update(self, joint_states: Dict, dt: float):
        if self.target_positions is None:
            self.target_positions = joint_states['positions'].copy()
        
        positions = joint_states['positions']
        velocities = joint_states['velocities']
        
        torques = []
        for i in range(len(positions)):
            error = self.target_positions[i] - positions[i]
            error_dot = -velocities[i]
            torque = self.kp * error + self.kd * error_dot
            torques.append(torque)
        
        self.apply_torque_control(torques)
    
    def reset(self):
        self.target_positions = None
```

### PID 控制器

```python
class PIDController(BaseController):
    """比例-积分-微分控制器"""
    
    def __init__(self, kp: float = 10.0, ki: float = 0.1, kd: float = 1.0):
        super().__init__(control_mode='torque')
        self.kp = kp
        self.ki = ki
        self.kd = kd
        self.target_positions = None
        self.integral_errors = None
    
    def update(self, joint_states: Dict, dt: float):
        if self.target_positions is None:
            self.target_positions = joint_states['positions'].copy()
            self.integral_errors = [0.0] * len(self.target_positions)
        
        positions = joint_states['positions']
        velocities = joint_states['velocities']
        
        torques = []
        for i in range(len(positions)):
            error = self.target_positions[i] - positions[i]
            error_dot = -velocities[i]
            
            # 积分项
            self.integral_errors[i] += error * dt
            
            # 积分限幅
            self.integral_errors[i] = max(-10.0, min(10.0, self.integral_errors[i]))
            
            # PID 控制律
            torque = (self.kp * error + 
                     self.ki * self.integral_errors[i] + 
                     self.kd * error_dot)
            torques.append(torque)
        
        self.apply_torque_control(torques)
    
    def reset(self):
        self.target_positions = None
        self.integral_errors = None
```

## 常见问题

### Q: 如何获取机器人链接状态？

A: 目前 `joint_states` 只包含关节信息。如需获取链接位置和方向，需要扩展 `sim_engine.py` 的 `get_joint_states()` 方法。

### Q: 控制器可以访问仿真引擎吗？

A: 可以，通过 `self.robot_id` 可以访问 PyBullet API：

```python
import pybullet as p

def update(self, joint_states: Dict, dt: float):
    # 获取基座位置
    base_pos, _ = p.getBasePositionAndOrientation(self.robot_id)
    
    # 获取链接状态
    link_state = p.getLinkState(self.robot_id, 0)
    
    # 控制逻辑
    pass
```

### Q: 如何实现多线程控制器？

A: 不建议在控制器中使用多线程，因为仿真循环是单线程的。如需异步操作，考虑使用协程或队列。

### Q: 控制器参数如何动态调整？

A: 可以通过添加 setter 方法或从配置文件加载参数：

```python
def set_gains(self, kp: float, kd: float):
    self.kp = kp
    self.kd = kd

def load_config(self, config_path: str):
    import json
    with open(config_path, 'r') as f:
        config = json.load(f)
        self.kp = config['kp']
        self.kd = config['kd']
```

## 资源

- [PyBullet 文档](https://pybullet.org/)
- [控制理论基础](https://en.wikipedia.org/wiki/Control_theory)
- [机器人控制教程](https://www.coursera.org/learn/robotics-flight)

## 支持

如有问题，请：
1. 查看示例控制器代码
2. 阅读单元测试
3. 提交 Issue 或 PR

---

**注意**：所有控制器必须在 16.67ms 内完成计算，以保持 60Hz 的仿真频率。如果控制器计算复杂，考虑优化算法或简化模型。