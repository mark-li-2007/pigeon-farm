# 🕊️ 鸽子养殖管理系统

商业鸽子养殖场全链条管理平台，支持多基地、多品种、多人协作。覆盖**鸽子档案、配对繁殖、鸽舍管理、日常饲养、健康防疫、销售采购、库存管理、数据导出**全流程。

---

## 📋 功能模块

| 模块 | 功能 |
|------|------|
| 🕊️ **鸽子档案** | 脚环号、血统管理、3代系谱图、羽色/性别/品种登记、照片管理 |
| 🧬 **配对繁殖** | 配对记录 → 产蛋记录 → 孵化记录 → 幼鸽自动建档 |
| 🏠 **鸽舍管理** | 基地 → 鸽舍 → 笼位 三级结构，笼位可视化布局 |
| 📋 **饲养日志** | 每日喂食记录（饲料类型、用量、饮水、保健砂、添加剂） |
| 💊 **健康检查** | 精神状态、粪便、飞行表现、体重记录 |
| 💉 **疫苗管理** | 接种记录 + 到期提醒（支持个体免疫和群体免疫） |
| 💰 **销售管理** | 鸽子/鸽蛋/肉鸽销售，客户管理，付款状态跟踪 |
| 🛒 **采购管理** | 饲料/药品/种鸽采购，自动联动库存 |
| 📦 **库存管理** | 饲料/药品库存 + 低库存预警 |
| 📊 **仪表盘** | 养殖数据概览 + 待处理提醒 |
| 🔔 **通知系统** | 疫苗到期、库存不足等自动通知 |
| 📥 **数据导出** | 鸽子档案、销售记录、采购记录、饲养日志 → Excel |
| 👥 **用户管理** | 多角色权限（管理员/饲养员/兽医），开放注册 |

---

## 🚀 快速开始

### 前置要求

- **Docker** 和 **Docker Compose**（推荐）
- 或者 Python 3.11+ / Node.js 22+（本地开发）

### 方式一：Docker 部署（推荐，给客户用）

```bash
# 1. 进入项目目录
cd pigeon-farm

# 2. 启动所有服务
docker compose up -d

# 3. 访问系统
# 浏览器打开：http://localhost:3000
# API 文档：http://localhost:8000/docs
```

首次启动后，数据库表会自动创建。

### 方式二：本地开发（开发调试用）

**启动后端：**

```bash
cd pigeon-farm/backend

# 安装依赖
pip install -r requirements.txt

# 启动（开发模式，支持热重载）
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**启动前端：**

```bash
cd pigeon-farm/frontend

# 安装依赖
npm install

# 启动
npm run dev
```

浏览器打开 `http://localhost:3000`。

---

## 👤 用户角色与权限

| 角色 | 权限说明 |
|------|----------|
| **系统管理员 (admin)** | 全部功能、用户管理、系统配置 |
| **管理员 (manager)** | 管理所有基地、销售采购审批、查看全部数据 |
| **饲养员 (breeder)** | 负责分配的鸽舍的日常日志、配对记录、健康检查 |
| **兽医 (vet)** | 健康检查、疫苗/用药记录 |

> ⚠️ **首次使用**：注册的第一个账号默认为"饲养员"，需要手动设为管理员。

### 设置管理员

连接数据库执行：

```sql
UPDATE users SET role = 'admin' WHERE username = '你的用户名';
```

如果用 Docker：

```bash
docker compose exec db psql -U pigeon -d pigeon_farm -c "UPDATE users SET role='admin' WHERE username='你的用户名';"
```

---

## 📖 使用指南

### 第一步：建立基础数据

1. **添加品种** — 登录后，在"鸽子档案"页面点击"添加鸽子"旁边的下拉，选择"品种管理"（或直接创建鸽子时选择品种）
2. **创建基地** — 进入"鸽舍管理"，点击"添加基地"（如：城北养殖基地）
3. **创建鸽舍** — 选择基地后，点击"添加鸽舍"（如：A栋 育种舍）
4. **批量添加笼位** — 选择鸽舍后，点击"批量添加笼位"，输入前缀和数量

### 第二步：录入鸽子

进入"鸽子档案" → 点击"添加鸽子"，填写：
- **脚环号**（必填，唯一标识）
- 品种、性别、羽色、出生日期
- 来源（自繁/购入）

### 第三步：日常使用

- **饲养日志** — 每天记录喂食情况
- **健康检查** — 定期检查鸽子健康状况
- **配对繁殖** — 选择公鸽和母鸽建立配对，记录产蛋和孵化
- **疫苗管理** — 记录免疫接种，系统自动提醒到期
- **销售/采购** — 记录交易，库存自动更新

### 数据导出

进入"数据导出"页面，选择需要导出的数据类型，点击"导出 Excel"即可下载。

---

## 🛠️ 技术架构

| 层 | 技术 |
|----|------|
| 后端框架 | Python FastAPI |
| 数据库 | PostgreSQL 16（推荐）/ SQLite（本地开发） |
| 前端框架 | React 18 + TypeScript |
| UI 组件库 | Ant Design 5 |
| 构建工具 | Vite |
| 容器化 | Docker + Docker Compose |

---

## 📁 项目结构

```
pigeon-farm/
├── backend/                    # 后端 API
│   ├── app/
│   │   ├── api/v1/endpoints/   # REST API 路由
│   │   ├── core/               # 配置、数据库、安全
│   │   ├── models/             # 数据库模型
│   │   ├── schemas/            # 请求/响应模型
│   │   └── main.py             # 应用入口
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                   # 前端界面
│   ├── src/
│   │   ├── pages/              # 各功能页面
│   │   ├── layouts/            # 布局组件
│   │   ├── services/           # API 调用封装
│   │   ├── store/              # 状态管理
│   │   └── App.tsx             # 应用路由
│   ├── Dockerfile
│   └── package.json
├── docs/                       # 文档
│   ├── REQUIREMENTS.md         # 需求文档
│   └── DATABASE.md             # 数据库设计
├── docker-compose.yml          # Docker 编排
├── .gitignore
└── README.md
```

---

## 🔧 配置说明

环境变量（可选，有默认值）：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./pigeon_farm.db` | 数据库连接（Docker 自动设为 PostgreSQL） |
| `SECRET_KEY` | 内置默认值 | JWT 签名密钥（生产环境请更换） |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `43200`（30天） | 登录有效期 |

Docker 部署时变量在 `docker-compose.yml` 中配置，本地开发可在 `backend/.env` 中覆盖。

---

## 📞 技术支持

- 数据库设计文档：[docs/DATABASE.md](docs/DATABASE.md)
- 需求文档：[docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- API 文档：启动后端后访问 `http://localhost:8000/docs`
