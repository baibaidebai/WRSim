# RobotSimilator - 机器人仿真项目

## 项目概述

这是一个轮腿机器人仿真项目，包含两个不同类型的轮腿机器人模型，支持 ROS 1 和 ROS 2 两种机器人操作系统，以及 MuJoCo 和 Gazebo 两种物理仿真环境。

### 主要内容

- **DM_Wheel_leg_robot**：基于 ROS 2 的轮腿机器人描述包，包含完整的 URDF 模型和 MuJoCo 仿真配置
- **RM_Serial_Wheeled-leg_Robot**：基于 ROS 1 的 RM 系列轮腿机器人描述包，支持 Gazebo 仿真

## 项目结构

```
src/model/
├── DM_Wheel_leg_robot/              # ROS 2 轮腿机器人包
│   ├── CMakeLists.txt               # CMake 构建配置
│   ├── package.xml                  # ROS 2 包元数据
│   ├── launch/                      # 启动文件
│   │   └── test_rviz.launch.py      # RViz2 可视化启动文件
│   ├── meshes/                      # 3D 网格模型（STL 格式）
│   ├── mjcf/                        # MuJoCo 仿真配置
│   │   └── wheel_legged_urdf_pkg_wiki.xml
│   └── urdf/                        # URDF 机器人描述文件
│       ├── wheel_legged_urdf_pkg.urdf
│       ├── wheel_legged_urdf_pkg_mujoco.xml
│       └── wheel_legged_urdf_pkg.csv
│
└── RM_Serial_Wheeled-leg_Robot/     # ROS 1 轮腿机器人包
    ├── CMakeLists.txt               # CMake 构建配置
    ├── package.xml                  # ROS 1 包元数据
    ├── config/                      # 配置文件
    │   └── joint_names_wheel_legged_open.yaml
    ├── launch/                      # 启动文件
    │   ├── display.launch           # RViz 显示启动文件
    │   └── gazebo.launch            # Gazebo 仿真启动文件
    ├── meshes/                      # 3D 网格模型（STL 格式）
    ├── mjcf/                        # MuJoCo 仿真配置
    │   └── RM_Serial_Wheeled-leg_Robot_wiki.xml
    └── urdf/                        # URDF 机器人描述文件
        ├── RM_Serial_Wheeled-leg_Robot.urdf
        ├── RM_Serial_Wheeled-leg_Robot_mujoco.xml
        └── RM_Serial_Wheeled-leg_Robot.csv
```

## 技术栈

### ROS 2 (DM_Wheel_leg_robot)
- **构建系统**：ament_cmake
- **核心依赖**：
  - launch_ros
  - robot_state_publisher
  - rviz2
  - joint_state_publisher
  - joint_state_publisher_gui
  - xacro

### ROS 1 (RM_Serial_Wheeled-leg_Robot)
- **构建系统**：catkin
- **核心依赖**：
  - roslaunch
  - robot_state_publisher
  - rviz
  - joint_state_publisher_gui
  - gazebo
  - gazebo_ros

### 仿真工具
- **MuJoCo**：高性能物理仿真器，用于 DM_Wheel_leg_robot
- **Gazebo**：机器人仿真环境，用于 RM_Serial_Wheeled-leg_Robot

## 构建和运行

### 前置要求

#### ROS 2 环境（用于 DM_Wheel_leg_robot）
- 安装 ROS 2（推荐使用 Humble 或更高版本）
- 安装必要的依赖包：
  ```bash
  sudo apt install ros-humble-launch-ros
  sudo apt install ros-humble-robot-state-publisher
  sudo apt install ros-humble-rviz2
  sudo apt install ros-humble-joint-state-publisher
  sudo apt install ros-humble-joint-state-publisher-gui
  sudo apt install ros-humble-xacro
  ```

#### ROS 1 环境（用于 RM_Serial_Wheeled-leg_Robot）
- 安装 ROS 1（推荐使用 Noetic）
- 安装必要的依赖包：
  ```bash
  sudo apt install ros-noetic-robot-state-publisher
  sudo apt install ros-noetic-rviz
  sudo apt install ros-noetic-joint-state-publisher-gui
  sudo apt install ros-noetic-gazebo-ros
  sudo apt install ros-noetic-gazebo-plugins
  ```

#### MuJoCo
- 安装 MuJoCo（用于物理仿真）
- 确保 MuJoCo 库在系统路径中

### 构建

#### 构建 ROS 2 包（DM_Wheel_leg_robot）

1. 创建 ROS 2 工作空间（如果尚未创建）：
   ```bash
   mkdir -p ~/ros2_ws/src
   ```

2. 将包链接或复制到工作空间：
   ```bash
   cd ~/ros2_ws/src
   ln -s /home/baibaidebai/桌面/RobotSimilator/src/model/DM_Wheel_leg_robot .
   ```

3. 构建：
   ```bash
   cd ~/ros2_ws
   source /opt/ros/humble/setup.bash
   colcon build --packages-select wheel_leg_description
   ```

4. 加载工作空间：
   ```bash
   source ~/ros2_ws/install/setup.bash
   ```

#### 构建 ROS 1 包（RM_Serial_Wheeled-leg_Robot）

1. 创建 ROS 1 工作空间（如果尚未创建）：
   ```bash
   mkdir -p ~/catkin_ws/src
   ```

2. 将包链接或复制到工作空间：
   ```bash
   cd ~/catkin_ws/src
   ln -s /home/baibaidebai/桌面/RobotSimilator/src/model/RM_Serial_Wheeled-leg_Robot .
   ```

3. 构建：
   ```bash
   cd ~/catkin_ws
   source /opt/ros/noetic/setup.bash
   catkin_make
   ```

4. 加载工作空间：
   ```bash
   source ~/catkin_ws/devel/setup.bash
   ```

### 运行

#### 运行 DM_Wheel_leg_robot（ROS 2）

**使用 RViz2 可视化**：
```bash
ros2 launch wheel_leg_description test_rviz.launch.py
```

这将启动：
- robot_state_publisher：发布机器人状态
- joint_state_publisher_gui：用于手动控制关节的 GUI
- rviz2：3D 可视化工具

**使用 MuJoCo 仿真**：
```bash
# 需要使用 MuJoCo Python API 或 mujoco-py 库
python -m mujoco mjcf/wheel_legged_urdf_pkg_wiki.xml
```

#### 运行 RM_Serial_Wheeled-leg_Robot（ROS 1）

**使用 RViz 可视化**：
```bash
roslaunch wl display.launch
```

这将启动：
- joint_state_publisher_gui：用于手动控制关节的 GUI
- robot_state_publisher：发布机器人状态
- rviz：3D 可视化工具

**使用 Gazebo 仿真**：
```bash
roslaunch wl gazebo.launch
```

这将启动：
- Gazebo 空世界
- 在 Gazebo 中加载机器人模型
- 发布静态 TF 变换

## 机器人模型详情

### DM_Wheel_leg_robot 机器人结构

**主要部件**：
- base_link：机器人主体
- 左侧系统：left_front_motor_link, left_back_motor_link, left_l1_link, left_l3_link, left_l4_link, left_wheel_motor_link
- 右侧系统：right_front_motor_link, right_back_motor_link, right_l1_link, right_l3_link, right_l4_link, right_wheel_motor_link
- 传感器：imu_link, lidar_link

**特征**：
- 使用 MuJoCo 进行高性能物理仿真
- 支持 3D 可视化
- 包含完整的惯性参数和碰撞几何

### RM_Serial_Wheeled-leg_Robot 机器人结构

**主要部件**：
- base_link：机器人主体
- 左侧系统：l_wheel_Link, lf0_Link, lf1_Link
- 右侧系统：r_wheel_Link, rf0_Link, rf1_Link

**关节**：
- lf0_Joint：左前腿第一关节
- lf1_Joint：左前腿第二关节
- l_Wheel_Joint：左轮关节
- rf0_Joint：右前腿第一关节
- rf1_Joint：右前腿第二关节
- r_Wheel_Joint：右轮关节

**特征**：
- 支持 Gazebo 仿真环境
- 简化的轮腿结构
- 配置文件存储关节名称（joint_names_wheel_legged_open.yaml）

## 开发约定

### URDF 文件规范

- URDF 文件由 SolidWorks 自动导出
- 使用标准化的 STL 网格格式
- 包含惯性参数、视觉几何和碰撞几何
- 关节类型主要包括 revolute（旋转关节）

### 文件组织

- **meshes/**：存放 STL 网格文件，文件名与 link 名称对应
- **urdf/**：存放 URDF 和相关配置文件
- **launch/**：存放启动文件，ROS 2 使用 Python (.py)，ROS 1 使用 XML
- **config/**：存放配置文件（YAML 格式）
- **mjcf/**：存放 MuJoCo 配置文件（XML 格式）

### 构建系统选择

- ROS 2 项目使用 `ament_cmake` 构建系统
- ROS 1 项目使用 `catkin` 构建系统
- CMakeLists.txt 文件负责安装必要的目录

### 颜色和材质

- 机器人部件使用统一的颜色方案（RGBA: 0.792, 0.819, 0.933, 1）
- 视觉和碰撞几何使用相同的网格模型

## 常见任务

### 添加新的机器人部件

1. 在 SolidWorks 中创建部件模型
2. 导出为 STL 文件，放入 `meshes/` 目录
3. 在 URDF 文件中添加对应的 link 和 joint 定义
4. 如果使用 MuJoCo，同步更新 MJCF 文件

### 修改关节参数

1. 编辑 URDF 文件中的 joint 定义
2. 修改关节类型、限制、动力学参数等
3. 更新配置文件（如 joint_names_wheel_legged_open.yaml）

### 创建新的启动文件

- **ROS 2**：在 `launch/` 目录下创建 Python 文件，使用 LaunchDescription
- **ROS 1**：在 `launch/` 目录下创建 XML 文件，使用 ROS 1 launch 格式

## 故障排除

### URDF 文件无法加载

- 检查 STL 文件路径是否正确
- 确认 URDF 语法是否正确
- 使用 `check_urdf` 工具验证 URDF 文件：
  ```bash
  check_urdf urdf/wheel_legged_urdf_pkg.urdf
  ```

### RViz 无法显示机器人

- 确保 robot_state_publisher 正在运行
- 检查 `/robot_description` 参数是否已发布
- 在 RViz 中添加 RobotModel 显示项并设置 Fixed Frame

### Gazebo 仿真启动失败

- 确认 Gazebo 和 gazebo_ros 已正确安装
- 检查 URDF 文件是否包含必要的 Gazebo 插件标签
- 确保 Gazebo 服务器版本与 ROS 版本兼容

### MuJoCo 仿真问题

- 确认 MuJoCo 许可证有效
- 检查 MJCF 文件语法
- 确认网格文件路径绝对路径正确

## 扩展开发

### 添加控制器

对于 ROS 1 (RM_Serial_Wheeled-leg_Robot)，可以使用 ROS 控制器：

1. 安装 ros_control 相关包：
   ```bash
   sudo apt install ros-noetic-ros-control
   sudo apt install ros-noetic-joint-state-controller
   sudo apt install ros-noetic-effort-controllers
   ```

2. 在 URDF 中添加 transmission 标签
3. 创建控制器配置文件
4. 启动控制器管理器

### 集成导航功能

- 安装 ROS Navigation Stack
- 配置代价地图和路径规划器
- 设置里程计和传感器数据源

## 相关资源

- [ROS 2 文档](https://docs.ros.org/)
- [ROS 1 文档](http://wiki.ros.org/)
- [URDF 教程](http://wiki.ros.org/urdf/Tutorials)
- [Gazebo 文档](https://classic.gazebosim.org/tutorials)
- [MuJoCo 文档](https://mujoco.readthedocs.io/)
- [SolidWorks to URDF Exporter](http://wiki.ros.org/sw_urdf_exporter)

## 维护者信息

- **包维护者**：TODO
- **联系邮箱**：TODO@email.com
- **许可证**：BSD

## 版本历史

- wheel_leg_description: 1.0.0 (ROS 2)
- wl: 1.0.0 (ROS 1)

---

**注意**：本项目包含两个独立的 ROS 包，分别用于不同的 ROS 版本。请根据您的 ROS 环境选择合适的包进行构建和运行。