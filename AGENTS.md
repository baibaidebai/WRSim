# WRSim - 轮腿机器人仿真平台

## 项目概述

WRSim (Wheel-Legged Robot Simulation) 是一个完整的轮腿机器人仿真平台，提供 Web 端实时 3D 可视化和物理仿真能力。项目采用前后端分离架构，专为低算力服务器设计，支持 60Hz 锁定仿真频率。

### 核心特性

- **60Hz 锁定仿真**：严格的 60Hz 仿真频率，确保一致的计时和性能
- **前后端分离**：后端运行物理仿真（PyBullet），前端负责 3D 渲染（React Three Fiber）
- **高性能通信**：使用 WebSocket + 二进制协议，避免 JSON 序列化开销
- **低算力优化**：专为低性能服务器设计，包含多种性能优化策略
- **灵活的控制接口**：支持自定义控制算法，提供抽象控制器基类
- **实时可视化**：基于 React Three Fiber 的 3D 渲染，目标 60FPS
- **ROS 兼容**：保留 ROS 1 和 ROS 2 机器人模型，支持 MuJoCo 和 Gazebo 仿真

## 项目结构

```
WRSim/
├── backend/                          # Python 后端服务器
│   ├── controllers/                  # 控制器实现
│   │   ├── __init__.py
│   │   ├── base.py                  # 抽象基类
│   │   ├── zero_controller.py       # 零力矩控制器
│   │   └── gravity_compensation.py  # 重力补偿控制器
│   ├── models/                      # URDF 机器人模型
│   │   └── default_robot.urdf
│   ├── main.py                      # FastAPI 入口和 WebSocket 服务器
│   ├── sim_engine.py                # PyBullet 仿真引擎封装
│   ├── protocol.py                  # 二进制通信协议
│   ├── requirements.txt             # Python 依赖
│   └── venv/                        # Python 虚拟环境
│
├── frontend/                         # React 前端应用
│   ├── src/
│   │   ├── components/              # React 组件
│   │   │   ├── Dashboard.tsx        # 性能仪表盘
│   │   │   ├── ControlPanel.tsx     # 控制面板
│   │   │   ├── RobotModel.tsx       # 3D 机器人模型
│   │   │   └── Scene.tsx            # 3D 场景容器
│   │   ├── hooks/                   # React Hooks
│   │   │   ├── useWebSocket.ts      # WebSocket 连接管理
│   │   │   └── protocol.ts          # 协议类型定义
│   │   ├── store/                   # Zustand 状态管理
│   │   │   └── useStore.ts
│   │   ├── types/                   # TypeScript 类型定义
│   │   │   └── index.ts
│   │   ├── App.tsx                  # 主应用组件
│   │   ├── main.tsx                 # React 入口
│   │   └── index.css                # 全局样式
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
│
├── src/model/                        # ROS 机器人模型（保留）
│   ├── DM_Wheel_leg_robot/          # ROS 2 轮腿机器人包
│   │   ├── CMakeLists.txt
│   │   ├── package.xml
│   │   ├── launch/
│   │   ├── meshes/                  # STL 网格文件
│   │   ├── mjcf/                    # MuJoCo 配置
│   │   └── urdf/                    # URDF 机器人描述文件
│   │
│   └── RM_Serial_Wheeled-leg_Robot/ # ROS 1 轮腿机器人包
│       ├── CMakeLists.txt
│       ├── package.xml
│       ├── config/
│       ├── launch/
│       ├── meshes/                  # STL 网格文件
│       ├── mjcf/                    # MuJoCo 配置
│       └── urdf/                    # URDF 机器人描述文件
│
├── README.md                         # 项目说明文档
├── HowToCtrl.md                      # 控制器开发指南
└── AGENTS.md                         # 本文档
```

## 技术栈

### 后端架构 (Python)

**核心框架**：
- **FastAPI 0.104.1**：高性能 Web 框架，提供 HTTP 和 WebSocket 支持
- **Uvicorn 0.24.0**：ASGI 服务器
- **WebSocket 12.0**：实时双向通信

**仿真引擎**：
- **PyBullet 3.2.5+**：物理仿真引擎（DIRECT 模式，无 GUI）
- **NumPy 1.24.3+**：数值计算

**设计特点**：
- 60Hz 锁定仿真循环
- 二进制协议通信（避免 JSON 开销）
- 碰撞过滤、简化摩擦模型等性能优化
- 可扩展的控制器架构

### 前端架构 (React + TypeScript)

**核心框架**：
- **React 18.2.0**：UI 框架
- **TypeScript 5.2.2**：类型安全
- **Vite 5.0.8**：构建工具

**3D 渲染**：
- **Three.js 0.158.0**：3D 图形库
- **@react-three/fiber 8.15.11**：React 集成
- **@react-three/drei 9.88.13**：辅助组件

**状态管理**：
- **Zustand 4.4.7**：轻量级状态管理

**样式**：
- **Tailwind CSS 3.3.5**：实用优先的 CSS 框架

**设计特点**：
- 60FPS 目标渲染帧率
- 实时 WebSocket 数据同步
- 响应式 3D 场景
- 模块化组件架构

### ROS 机器人模型（保留）

**DM_Wheel_leg_robot (ROS 2)**：
- **构建系统**：ament_cmake
- **核心依赖**：launch_ros, robot_state_publisher, rviz2, xacro
- **仿真工具**：MuJoCo

**RM_Serial_Wheeled-leg_Robot (ROS 1)**：
- **构建系统**：catkin
- **核心依赖**：roslaunch, robot_state_publisher, rviz, gazebo_ros
- **仿真工具**：Gazebo

## 系统要求

### 后端环境
- Python 3.8+
- 操作系统：Linux / Windows / macOS
- 无需 GPU（PyBullet 运行在 CPU 上）

### 前端环境
- Node.js 16+
- 现代浏览器（Chrome、Firefox、Edge）
- WebGL 支持

### ROS 环境（可选）
- ROS 2 Humble 或更高版本（用于 DM_Wheel_leg_robot）
- ROS 1 Noetic（用于 RM_Serial_Wheeled-leg_Robot）

## 安装和配置

### 后端安装

```bash
cd backend

# 创建虚拟环境（推荐）
python -m venv venv

# 激活虚拟环境
# Linux/macOS:
source venv/bin/activate
# Windows:
venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt
```

### 前端安装

```bash
cd frontend

# 安装依赖
npm install
```

### ROS 模型构建（可选）

#### 构建 ROS 2 包

```bash
cd ~/ros2_ws/src
ln -s /path/to/WRSim/src/model/DM_Wheel_leg_robot .

cd ~/ros2_ws
source /opt/ros/humble/setup.bash
colcon build --packages-select wheel_leg_description
source install/setup.bash
```

#### 构建 ROS 1 包

```bash
cd ~/catkin_ws/src
ln -s /path/to/WRSim/src/model/RM_Serial_Wheeled-leg_Robot .

cd ~/catkin_ws
source /opt/ros/noetic/setup.bash
catkin_make
source devel/setup.bash
```

## 启动指南

### 启动 Web 仿真平台

#### 1. 启动后端服务器

```bash
cd backend
source venv/bin/activate  # 如果使用虚拟环境
python main.py
```

后端服务器将在 `http://localhost:8000` 启动，WebSocket 端点为 `ws://localhost:8000/ws`

#### 2. 启动前端开发服务器

```bash
cd frontend
npm run dev
```

前端开发服务器将在 `http://localhost:3000` 启动

#### 3. 访问应用

打开浏览器访问 `http://localhost:3000`，即可看到机器人仿真界面。

### 运行 ROS 仿真（可选）

#### DM_Wheel_leg_robot (ROS 2)

```bash
# RViz2 可视化
ros2 launch wheel_leg_description test_rviz.launch.py

# MuJoCo 仿真
python -m mujoco mjcf/wheel_legged_urdf_pkg_wiki.xml
```

#### RM_Serial_Wheeled-leg_Robot (ROS 1)

```bash
# RViz 可视化
roslaunch wl display.launch

# Gazebo 仿真
roslaunch wl gazebo.launch
```

## Web 平台使用指南

### 基本操作

1. **连接**：启动后，前端会自动连接到后端服务器
2. **选择控制器**：在控制面板中选择控制器算法
3. **重置仿真**：点击"Reset Simulation"重置机器人到初始状态
4. **施加外力**：使用滑块调整外力大小，点击"Apply Force"施加力

### 可用控制器

- **Zero Controller**：零力矩控制器，机器人自由落体
- **Gravity Compensation**：重力补偿控制器，机器人保持当前姿态

### 自定义控制器

参考 `HowToCtrl.md` 文档了解如何开发自定义控制器。

### 性能监控

前端仪表盘显示以下性能指标：

- **FPS**：前端渲染帧率（目标 60FPS）
- **Frequency**：实际仿真频率
- **Avg Step**：平均步骤耗时（毫秒）
- **Max Step**：最大步骤耗时（毫秒）
- **Overloads**：超时次数

如果 `Overloads > 0`，说明服务器算力不足，需要：
1. 进一步优化物理设置
2. 升级服务器硬件

## API 文档

### HTTP 端点

- `GET /` - 服务器信息和可用控制器列表
- `GET /health` - 健康检查和性能统计
- `GET /controllers` - 列出所有可用控制器

### WebSocket 端点

- `ws://localhost:8000/ws` - 仿真数据流

### 通信协议

#### 服务器到客户端（二进制）

```
[Timestamp(uint32)][Count(uint32)][{ID(int32), Pos(3xfloat32), Quat(4xfloat32)}...]
```

#### 客户端到服务器（JSON）

```json
{
  "type": "reset|controller|apply_force|status",
  "controller": "controller_name",
  "link_index": -1,
  "force": [0, 0, 100]
}
```

命令类型：
- `reset`：重置仿真
- `controller`：切换控制器
- `apply_force`：施加外力
- `status`：获取状态

#### 坐标系转换

**前后端坐标系统差异**：

- **后端（PyBullet）**：使用 **Z 轴向上** 的右手坐标系
  - X 轴：向右
  - Y 轴：向前
  - Z 轴：向上

- **前端（Three.js）**：使用 **Y 轴向上** 的右手坐标系
  - X 轴：向右
  - Y 轴：向上
  - Z 轴：向前

**坐标转换公式**：

1. **位置转换**：
   ```
   PyBullet (x, y, z) → Three.js (x, z, -y)
   ```

2. **四元数转换**：
   ```
   应用 -90 度绕 X 轴旋转
   rotationQuat = Quaternion(-90°, axis=(1, 0, 0))
   transformedQuat = rotationQuat × originalQuat
   ```

**转换实现（前端 RobotModel.tsx）**：

```typescript
const transformCoordinates = (pos: number[], quat: number[]) => {
  // 位置转换：PyBullet (x, y, z) -> Three.js (x, z, -y)
  const newPos = [pos[0], pos[2], -pos[1]];
  
  // 四元数转换：-90度绕X轴
  const pybulletQuat = new THREE.Quaternion(quat[0], quat[1], quat[2], quat[3]);
  const rotationQuat = new THREE.Quaternion();
  rotationQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const transformedQuat = rotationQuat.clone().multiply(pybulletQuat);
  
  return { position: newPos, quaternion: transformedQuat };
};
```

**验证方法**：

- 机器人应正立（头部朝上）
- 重力方向应为 Y 轴向下
- 轮子应正确接触地面
- 各部件的局部坐标系箭头（红色=X，绿色=Y，蓝色=Z）应符合预期

## 控制器开发

### 基础控制器

所有控制器必须继承自 `BaseController` 抽象基类：

```python
from controllers.base import BaseController
from typing import Dict, List

class MyController(BaseController):
    def __init__(self, kp: float = 10.0, kd: float = 1.0):
        super().__init__(control_mode='torque')
        self.kp = kp
        self.kd = kd
        self.target_positions = None
    
    def update(self, joint_states: Dict, dt: float):
        """每 60Hz 调用一次"""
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
        """重置控制器状态"""
        self.target_positions = None
```

### 注册控制器

在 `backend/controllers/__init__.py` 中注册：

```python
from .my_controller import MyController

CONTROLLER_REGISTRY['my_controller'] = MyController
__all__ = [
    'BaseController',
    'ZeroController',
    'GravityCompensationController',
    'MyController',
]
```

### 控制模式

基类提供三种控制模式：

1. **位置控制**：`apply_position_control(positions, forces)`
2. **速度控制**：`apply_velocity_control(velocities, forces)`
3. **力矩控制**：`apply_torque_control(torques)`

### 性能要求

- 控制器 `update()` 方法必须在 16.67ms 内完成
- 使用 NumPy 向量化操作优化性能
- 避免在更新循环中进行大量计算

更多详细示例和最佳实践，请参考 `HowToCtrl.md`。

## 机器人模型

### default_robot.urdf

当前 Web 平台使用的默认机器人模型，位于 `backend/models/default_robot.urdf`。

**修改机器人模型**：

1. 准备 URDF 文件
2. 放置在 `backend/models/` 目录
3. 修改 `backend/main.py` 中的 `DEFAULT_URDF_PATH`

### ROS 机器人模型

#### DM_Wheel_leg_robot 机器人结构

**主要部件**：
- base_link：机器人主体
- 左侧系统：left_front_motor_link, left_back_motor_link, left_l1_link, left_l3_link, left_l4_link, left_wheel_motor_link
- 右侧系统：right_front_motor_link, right_back_motor_link, right_l1_link, right_l3_link, right_l4_link, right_wheel_motor_link
- 传感器：imu_link, lidar_link

#### RM_Serial_Wheeled-leg_Robot 机器人结构

**主要部件**：
- base_link：机器人主体
- 左侧系统：l_wheel_Link, lf0_Link, lf1_Link
- 右侧系统：r_wheel_Link, rf0_Link, rf1_Link

## 性能优化

### 后端优化

已实施的优化策略：

1. **碰撞过滤**：禁用不必要的碰撞对
2. **简化摩擦模型**：使用简化的摩擦系数
3. **减少迭代次数**：物理求解器迭代次数从 10 减少到 5
4. **无子步**：禁用子步以提高性能
5. **二进制协议**：避免 JSON 序列化开销
6. **DIRECT 模式**：无 GUI 的 PyBullet 模式

### 前端优化

- 使用 React Three Fiber 高效渲染
- WebSocket 批量传输数据
- 防抖和节流策略
- 虚拟化长列表

### 性能基准

在典型的低性能服务器上（2核 CPU，4GB RAM）：

- **仿真频率**：60Hz（稳定）
- **平均步骤耗时**：8-12ms
- **前端 FPS**：55-60
- **内存使用**：~200MB（后端）+ ~100MB（前端）

## 故障排除

### 连接失败

1. 确认后端服务器正在运行
2. 检查防火墙设置
3. 确认 WebSocket 端点 URL 正确（默认：ws://localhost:8000/ws）

### 仿真卡顿

1. 检查性能指标（Avg Step、Max Step）
2. 确认没有其他高 CPU 使用率进程
3. 尝试降低物理精度（修改 `sim_engine.py`）
4. 检查控制器计算是否超时

### 前端 FPS 低

1. 确认浏览器支持 WebGL
2. 检查是否有浏览器扩展影响性能
3. 尝试使用不同的浏览器
4. 减少场景中的对象数量

### URDF 文件无法加载

1. 检查 URDF 文件路径是否正确
2. 确认 URDF 语法是否正确
3. 使用 `check_urdf` 工具验证 URDF 文件

### 控制器不工作

1. 确认控制器已正确注册
2. 检查控制器是否正确继承自 `BaseController`
3. 验证 `update()` 方法实现是否正确
4. 检查控制模式设置是否匹配

## 开发指南

### 添加新的控制器

1. 在 `backend/controllers/` 创建新文件
2. 继承 `BaseController` 并实现必需方法
3. 在 `__init__.py` 中注册控制器
4. 重启后端服务器测试

### 修改机器人模型

1. 准备 URDF 文件（可从 SolidWorks 导出）
2. 放置在 `backend/models/` 目录
3. 修改 `backend/main.py` 中的 `DEFAULT_URDF_PATH`
4. 重启后端服务器

### 自定义前端

前端代码使用现代 React 模式：
- 函数组件
- Hooks（useWebSocket, useState, useEffect）
- TypeScript 类型安全
- Tailwind CSS 样式
- Zustand 状态管理

### 添加新的 REST API

在 `backend/main.py` 中添加新的路由：

```python
@app.get("/custom-endpoint")
async def custom_endpoint():
    return {"data": "your data"}
```

### 扩展通信协议

修改 `backend/protocol.py` 和 `frontend/src/hooks/protocol.ts` 以支持新的消息类型。

## 扩展开发

### 添加控制器库

可以使用现有的控制理论库：

```bash
pip install control  # Python Control Systems Library
pip install scipy   # 科学计算库
```

### 集成导航功能

- 安装 ROS Navigation Stack（用于 ROS 环境）
- 配置代价地图和路径规划器
- 设置里程计和传感器数据源

### 机器学习集成

- 使用 PyTorch 或 TensorFlow 训练控制器
- 实现 RL（强化学习）算法
- 与 OpenAI Gym 集成

## 相关资源

### Web 平台相关
- [FastAPI 文档](https://fastapi.tiangolo.com/)
- [React 文档](https://react.dev/)
- [React Three Fiber 文档](https://docs.pmnd.rs/react-three-fiber)
- [PyBullet 文档](https://pybullet.org/)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)

### ROS 相关
- [ROS 2 文档](https://docs.ros.org/)
- [ROS 1 文档](http://wiki.ros.org/)
- [URDF 教程](http://wiki.ros.org/urdf/Tutorials)
- [Gazebo 文档](https://classic.gazebosim.org/tutorials)
- [MuJoCo 文档](https://mujoco.readthedocs.io/)

### 控制理论
- [控制理论基础](https://en.wikipedia.org/wiki/Control_theory)
- [机器人控制教程](https://www.coursera.org/learn/robotics-flight)
- [SolidWorks to URDF Exporter](http://wiki.ros.org/sw_urdf_exporter)

## 项目维护

### 维护者信息

- **项目名称**：WRSim - Wheel-Legged Robot Simulation Platform
- **版本**：1.0.0
- **许可证**：BSD
- **联系方式**：TODO@email.com

### 版本历史

- **1.0.0** (2024)：
  - 初始 Web 平台发布
  - FastAPI + React 架构
  - 60Hz 锁定仿真
  - 可扩展控制器架构
  - ROS 1/2 模型支持

## 贡献指南

欢迎提交问题和拉取请求！

**贡献流程**：

1. Fork 项目
2. 创建功能分支（`git checkout -b feature/AmazingFeature`）
3. 提交更改（`git commit -m 'Add some AmazingFeature'`）
4. 推送到分支（`git push origin feature/AmazingFeature`）
5. 开启 Pull Request

**代码规范**：

- 后端：遵循 PEP 8
- 前端：遵循 ESLint 规则
- 添加适当的注释和文档
- 编写单元测试

## 致谢

- PyBullet 物理引擎
- React Three Fiber 3D 渲染
- FastAPI Web 框架
- Zustand 状态管理
- ROS 机器人操作系统
- MuJoCo 仿真环境
- Gazebo 仿真环境

---

**注意**：
- Web 平台（backend + frontend）是主要的仿真环境，推荐使用
- ROS 模型（src/model）保留用于兼容性和特殊用途
- 所有控制器必须在 16.67ms 内完成计算，以保持 60Hz 的仿真频率
- 项目专为低算力服务器设计，已实施多种性能优化策略