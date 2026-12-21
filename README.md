# 职业院校在线课程学习管理系统设计与实现

> Design and Implementation of an Online Course Learning Management System for Vocational Colleges
>
> 湛江科技学院 2027 届本科生毕业论文（设计） · 计算机工程学院
> 学生姓名：叶金凤　学号：2023108080230　指导教师：林承林
>
> 本仓库为该论文的**在线演示站**，站点显示名称、功能口径、技术栈与测试口径均跟随上述 Word 文档，与其他项目无关。

---

## 一、论文对应关系

| 论文章节 | 站点内容 |
| --- | --- |
| 摘要 | 项目定位、三项职业院校特色设计（实操作业、教务处统一下发、轻量化学情统计） |
| 第 2 章 / 表 5-1 | 技术栈：Vue3 + Element Plus + Vite、SpringBoot 3.x + MyBatis-Plus、MySQL 8.0、JDK 17 |
| 表 3-1 | 三类角色：教务处管理人员、任课教师、在校学生 |
| 表 3-2 | 功能模块：身份认证与权限管理、用户与班级管理、课程分类管理、课程资源管理、课堂签到、实操作业管理、学情统计、系统参数配置 |
| 5.2–5.6 | 登录与身份认证、课程资源管理、课堂签到、实操作业、学情统计各模块视图 |
| 表 6-2 / 表 6-3 | 「系统测试」视图内置 T01–T16 共 16 条用例，可实时运行接口冒烟测试 |
| 6.4–6.5 | 兼容性与异常测试口径：Chrome 120 / Edge 120 / Firefox 121、1366×768 与 1920×1080；三轮 46 条用例 |

统计口径：签到率、作业提交率、实训完成率、平均得分，按课程 / 班级 / 学生三维由过程数据自动聚合。

---

## 二、在线查看

**在线地址**：https://schallschall.github.io/practicum-lms/

或任选其一：
1. **单文件直开**：双击 `index.html`，无需环境、无需联网，模拟数据已内嵌。
2. **一键启动服务**：`bash deploy.sh 8080`，访问 `http://<服务器IP>:8080`，登录、签到、提交、评分、授权写操作持久化。
3. **静态托管**：把 `index.html`、`lib/`、`app/`、`manifest.json`、图标上传到 Pages / COS / Nginx 即得公网网址。

## 三、演示账号

密码统一 `123456`（登录页可一键填入）：

| 账号 | 角色 | 数据范围 |
| --- | --- | --- |
| `admin` | 教务处管理人员 | 全校汇总数据 |
| `teacher_zhang` | 任课教师 | 仅被分配班级的数据 |
| `stu_2026001` / `002` / `003` | 在校学生 | 仅本人的课程、签到与成绩 |

## 四、数据模拟填充

`seed_mock.sql` 为可导入 MySQL 8.0 的模拟数据脚本，与 `database/schema.sql` 配套；`mock_data.json` 为站点内嵌数据。生成脚本 `gen_mock.py` 以固定种子生成 8 个班级、6 位教师、120 名学生、16 门课程及签到 / 提交 / 评分过程记录，并由过程数据自动派生学习记录。

```bash
mysql -uroot -p < seed_mock.sql
```

## 五、工程化

```bash
bash build.sh                               # 生成数据 + 构建 index.html + 语法门禁
bash deploy.sh 8080                         # 启动服务 + 健康检查
python3 e2e.py                              # 18 视图 × 3 角色 × 3 端回归
python3 tools/browser-check/verify_local.py  # 轻量浏览器巡检
```

`.github/workflows/deploy.yml` 提供 push 后的构建校验与产物上传。

## 六、目录结构

| 路径 | 用途 |
| --- | --- |
| `index.html` | 站点入口（内嵌模拟数据，可独立打开） |
| `lib/ui.css`、`lib/common.js`、`lib/echarts.min.js` | 统一设计系统、共用工具、Apache ECharts |
| `app/core.js` | 状态、双引擎 API、路由、布局、组件、图表封装 |
| `app/views-*.js` | 18 个视图 |
| `server.py` | 静态服务 + 模拟 RESTful API + 数据权限 + 异步落盘 |
| `seed_mock.sql` | 模拟数据脚本 |
| `shots/` | 系统运行界面截图（已回填至论文第 5 章） |

> 原 SpringBoot + Vue 工程请见 `vocational-lms-project.zip`；本仓库仅为该论文的在线演示站，接口契约与原工程一致。
