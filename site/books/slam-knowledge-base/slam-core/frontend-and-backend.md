---
title: 安装 Python 及 VSCode 等开发环境
sidebar_position: 2
---

# 安装Python及VSCode 等开发环境

## 1. 安装 Python 环境

安装 Python：建议使用 Python 3.7 及以上版本。

### 1.1 下载地址

- Python 官网（opens new window）

特别提示：安装时务必勾选 **Add Python to PATH**（将 Python 添加到环境变量）。

## 2. 安装 IDE（建议 VSCode、PyCharm 或 Trae）

### 2.1 下载地址

- Visual Studio Code 官网（opens new window）

### 2.2 安装 Python 插件（Extensions）

VSCode 安装完成后，在「扩展」中分别添加：

- 简体中文
- Python

### 2.3 选择 Python 解释器

选择 Python 3.13 安装路径下的解释器（Windows 一般是 `.exe`）。

1. 使用 `Ctrl+Shift+P` 打开 Command Palette
2. 输入关键字 `python select`
3. 选择 `Python: Select Interpreter`
4. 在弹出的解释器列表中选择目标解释器

### 2.4 安装常用库（VSCode 终端执行）

```bash showLineNumbers
pip install numpy -i https://pypi.tuna.tsinghua.edu.cn/simple
pip install pandas -i https://pypi.tuna.tsinghua.edu.cn/simple
pip install backtrader -i https://pypi.tuna.tsinghua.edu.cn/simple
pip install vectorbt -i https://pypi.tuna.tsinghua.edu.cn/simple
```

## 3. VSCode 调试 Python 文件

在 VSCode 中打开要调试的文件（如 `tdxdemo.py`）：

1. 在代码行号左侧单击，出现红点表示断点已设置
2. 点击左侧「运行和调试」图标（或按 `Ctrl+Shift+D`）
3. 选择并启动调试配置（调试器类型选择 `Python Debugger`）
4. 完成后 VSCode 会在项目根目录自动创建 `.vscode/launch.json`
5. 调试下拉菜单默认会出现“Python 文件”配置
6. 按 `F5` 或点击绿色“开始调试”按钮启动

显示选择调试配置“Python 文件”后，即可调试当前打开的 Python 文件，并查看变量等信息。

## 4. 用户 py 文件位置

在策略管理器界面点击「文件位置」。

常见目录说明：

- 用户 py 文件：客户端 `PYPlugins/user` 目录
- 运行过程生成文件：`PYPlugins/data` 和 `PYPlugins/file` 目录




