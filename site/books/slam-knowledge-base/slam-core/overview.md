---
title: 概览
sidebar_position: 1
---

# SLAM 核心算法

本 book 聚焦于前端工程实践常用的 SLAM 核心知识组织方式，用于演示文档站结构和导航能力。

- 前端文档可按章节持续迭代
- 侧边栏顺序由 `sidebar_position` 与 `book.config.json` 控制
- 每次提交后可由 GitHub Pages 自动更新


```cpp title="study_impl.hpp" showLineNumbers
#pragma once

#include <memory>
#include <thread>
#include <atomic>

#include "helloworld/helloworld.hpp"

namespace project {
namespace study {

class StudyImpl {
 public:
    StudyImpl();
    ~StudyImpl();
    bool Init();
    void StudyProcess();
    bool ShutDown();

 private:
    bool CreateStudyPipeline();

    static constexpr uint32_t kSleepTimeMS = 1000;

    std::unique_ptr<HelloWord> hello_task_ = nullptr;

    std::unique_ptr<std::thread> main_thread_;
    std::atomic<bool> need_exit_{false};
};
}  // namespace study
}  // namespace project


```



