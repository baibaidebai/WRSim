# Robot Simulation Platform

基于 PyBullet 的轮腿机器人仿真平台，支持前后端分离架构和实时 3D 可视化。

## 项目特性

- **60Hz 锁定仿真**：严格的 60Hz 仿真频率，确保一致的计时和性能
- **前后端分离**：后端运行物理仿真，前端负责 3D 渲染
- **高性能通信**：使用 WebSocket + 二进制协议，避免 JSON 序列化开销
- **低算力优化**：专为低性能服务器设计，包含多种性能优化
- **灵活的控制接口**：支持自定义控制算法，提供抽象控制器基类
- **实时可视化**：基于 React Three Fiber 的 3D 渲染，60FPS 目标帧率

## 架构概述

### 后端 (Python)
- **FastAPI**: Web 框架和 WebSocket 服务器
- **PyBullet**: 物理仿真引擎 (DIRECT 模式)
- **自定义控制器**: 支持动态加载控制算法

### 前端 (React + TypeScript)
- **React Three Fiber**: 3D 渲染
- **Zustand**: 状态管理
- **WebSocket**: 实时数据传输
- **Tailwind CSS**: 样式

## 系统要求

### 后端
- Python 3.8+
- Linux/Windows/macOS
- 无需 GPU（PyBullet 运行在 CPU 上）

### 前端
- Node.js 16+
- 现代浏览器（Chrome、Firefox、Edge）

## 安装

### 后端安装

```bash
cd backend

# 创建虚拟环境（推荐）
python -m venv venv
source venv/bin/activate  # Linux/macOS
# 或
venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.txt
```

### 前端安装

```bash
cd frontend

# 安装依赖
npm install
```

## 启动说明

### 1. 启动后端服务器

```bash
cd backend
source venv/bin/activate  # 如果使用虚拟环境
python main.py
```

后端服务器将在 `http://localhost:8000` 启动，WebSocket 端点为 `ws://localhost:8000/ws`

### 2. 启动前端开发服务器

```bash
cd frontend
npm run dev
```

前端开发服务器将在 `http://localhost:3000` 启动

### 3. 访问应用

打开浏览器访问 `http://localhost:3000`，即可看到机器人仿真界面。

## ⚠️ 重要：60Hz 限制说明

### 为什么是 60Hz？

1. **性能约束**：本项目专为低算力服务器设计，60Hz 提供了性能和精度的最佳平衡
2. **一致性**：固定频率确保仿真行为一致，便于 sim2sim 验证
3. **实时性**：60Hz 足够实时，同时给计算留出足够的时间（16.67ms）

### 严格限制

- **仿真步长**：`dt = 1/60 ≈ 0.01667` 秒
- **计算时间**：每个步骤必须在 16.67ms 内完成
- **超时处理**：如果计算超时，系统会优先保证仿真不崩溃，可能降低精度

### 性能优化

后端已实施以下优化：

1. **碰撞过滤**：禁用不必要的碰撞对
2. **简化摩擦模型**：使用简化的摩擦系数
3. **减少迭代次数**：物理求解器迭代次数从 10 减少到 5
4. **无子步**：禁用子步以提高性能
5. **二进制协议**：避免 JSON 序列化开销

### 监控性能

前端仪表盘会显示以下性能指标：

- **FPS**：前端渲染帧率（目标 60FPS）
- **Frequency**：实际仿真频率
- **Avg Step**：平均步骤耗时（毫秒）
- **Max Step**：最大步骤耗时（毫秒）
- **Overloads**：超时次数

如果 `Overloads > 0`，说明服务器算力不足，需要：
1. 降低仿真频率（不推荐，会影响 sim2sim 一致性）
2. 进一步优化物理设置
3. 升级服务器硬件

## 使用指南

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

## 项目结构

```
.
├── backend/
│   ├── controllers/          # 控制器实现
│   │   ├── __init__.py
│   │   ├── base.py          # 抽象基类
│   │   ├── zero_controller.py
│   │   └── gravity_compensation.py
│   ├── models/              # URDF 模型文件
│   │   └── default_robot.urdf
│   ├── main.py              # FastAPI 入口
│   ├── sim_engine.py        # PyBullet 封装
│   ├── protocol.py          # 二进制协议
│   └── requirements.txt     # Python 依赖
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React 组件
│   │   │   ├── Dashboard.tsx
│   │   │   ├── ControlPanel.tsx
│   │   │   ├── RobotModel.tsx
│   │   │   └── Scene.tsx
│   │   ├── hooks/           # React Hooks
│   │   │   ├── useWebSocket.ts
│   │   │   └── protocol.ts
│   │   ├── store/           # Zustand 状态
│   │   │   └── useStore.ts
│   │   ├── types/           # TypeScript 类型
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
│
├── README.md
└── HowToCtrl.md
```

## API 文档

### HTTP 端点

- `GET /` - 服务器信息
- `GET /health` - 健康检查
- `GET /controllers` - 列出可用控制器

### WebSocket 端点

- `ws://localhost:8000/ws` - 仿真数据流

### 协议格式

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

## 故障排除

### 连接失败

1. 确认后端服务器正在运行
2. 检查防火墙设置
3. 确认 WebSocket 端点 URL 正确

### 仿真卡顿

1. 检查性能指标（Avg Step、Max Step）
2. 确认没有其他高 CPU 使用率进程
3. 尝试降低物理精度（修改 `sim_engine.py`）

### 前端 FPS 低

1. 确认浏览器支持 WebGL
2. 检查是否有浏览器扩展影响性能
3. 尝试使用不同的浏览器

## 开发指南

### 添加新的控制器

参考 `HowToCtrl.md` 文档。

### 修改机器人模型

1. 准备 URDF 文件
2. 放置在 `backend/models/` 目录
3. 修改 `backend/main.py` 中的 `DEFAULT_URDF_PATH`

### 自定义前端

前端代码使用现代 React 模式：
- 函数组件
- Hooks
- TypeScript
- Tailwind CSS

## 性能基准

在典型的低性能服务器上（2核 CPU，4GB RAM）：

- **仿真频率**：60Hz（稳定）
- **平均步骤耗时**：8-12ms
- **前端 FPS**：55-60
- **内存使用**：~200MB（后端）+ ~100MB（前端）

## 许可证

BSD

## 贡献

欢迎提交问题和拉取请求！

## 联系方式

- **维护者**：TODO
- **邮箱**：TODO@email.com

## 致谢

- PyBullet 物理引擎
- React Three Fiber 3D 渲染
- FastAPI Web 框架
- Zustand 状态管理