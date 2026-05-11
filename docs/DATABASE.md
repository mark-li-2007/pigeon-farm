# 数据库设计文档

## Entity-Relationship Overview

```
基地 (Farm) 1──N 鸽舍 (Loft) 1──N 笼位 (Cage)
品种 (Breed) 1──N 鸽子 (Pigeon) N──1 笼位
鸽子 N──N 配对 (Pairing) → 产蛋 → 孵化 → 幼鸽
鸽子 1──N 饲养日志 (FeedingLog)
鸽子 1──N 健康记录 (HealthRecord)
鸽子 1──N 疫苗记录 (VaccineRecord)
鸽子 1──N 用药记录 (MedicationRecord)
```

## 表结构

### users - 用户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| username | VARCHAR(50) | 用户名，唯一 |
| email | VARCHAR(100) | 邮箱 |
| hashed_password | VARCHAR(255) | 密码哈希 |
| role | VARCHAR(20) | admin / manager / breeder / vet |
| phone | VARCHAR(20) | 手机号 |
| avatar_url | VARCHAR(500) | 头像 |
| is_active | BOOLEAN | 是否启用 |
| created_at | TIMESTAMP | 创建时间 |

### user_loft_assignments - 用户鸽舍分配
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| user_id | UUID FK | 用户 |
| loft_id | UUID FK | 鸽舍 |
| assigned_at | TIMESTAMP | 分配时间 |

### farms - 基地表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| name | VARCHAR(100) | 基地名称 |
| address | VARCHAR(500) | 地址 |
| contact_person | VARCHAR(50) | 负责人 |
| contact_phone | VARCHAR(20) | 联系电话 |
| created_at | TIMESTAMP | |

### lofts - 鸽舍表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| farm_id | UUID FK | 所属基地 |
| name | VARCHAR(100) | 鸽舍名称/编号 |
| loft_type | VARCHAR(20) | breeding/racing/fattening |
| capacity | INTEGER | 总笼位数 |
| description | TEXT | 备注 |
| created_at | TIMESTAMP | |

### cages - 笼位表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| loft_id | UUID FK | 所属鸽舍 |
| cage_number | VARCHAR(50) | 笼位编号 |
| row_position | INTEGER | 排 |
| col_position | INTEGER | 列 |
| max_capacity | INTEGER | 最大容量(默认2) |
| status | VARCHAR(20) | available/occupied/under_maintenance |
| notes | TEXT | 备注 |

### breeds - 品种表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| name | VARCHAR(100) | 品种名 |
| category | VARCHAR(20) | meat/racing/ornamental |
| feed_formula | TEXT | 推荐饲料配方（JSON） |
| vaccine_schedule | TEXT | 免疫程序（JSON） |
| breeding_cycle_days | INTEGER | 繁殖周期（天） |
| incubation_days | INTEGER | 孵化天数（默认18） |
| description | TEXT | 品种描述 |

### pigeons - 鸽子表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| ring_number | VARCHAR(50) | 脚环号，唯一 |
| auto_id | VARCHAR(20) | 系统自动编号 |
| breed_id | UUID FK | 品种 |
| gender | VARCHAR(10) | male/female/unknown |
| color | VARCHAR(50) | 羽色 |
| birth_date | DATE | 出生日期 |
| source | VARCHAR(20) | self_raised/purchased |
| father_id | UUID FK | 父鸽 |
| mother_id | UUID FK | 母鸽 |
| cage_id | UUID FK | 当前笼位 |
| status | VARCHAR(20) | active/breeding/treatment/culled/sold |
| weight_grams | DECIMAL | 体重(g) |
| notes | TEXT | 备注 |
| tags | VARCHAR(200) | 标签（逗号分隔） |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### pigeon_photos - 鸽子照片表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pigeon_id | UUID FK | 鸽子 |
| url | VARCHAR(500) | 照片URL |
| is_primary | BOOLEAN | 是否主照片 |
| uploaded_at | TIMESTAMP | |

### pairings - 配对记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| male_pigeon_id | UUID FK | 公鸽 |
| female_pigeon_id | UUID FK | 母鸽 |
| cage_id | UUID FK | 配对笼位 |
| pairing_date | DATE | 配对日期 |
| end_date | DATE | 结束日期(可为空) |
| status | VARCHAR(20) | active/completed/failed |
| notes | TEXT | |

### egg_records - 产蛋记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pairing_id | UUID FK | 批次 |
| lay_date | DATE | 产蛋日期 |
| egg_count | INTEGER | 蛋数 |
| fertile_count | INTEGER | 受精蛋数 |

### hatching_records - 孵化记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| egg_record_id | UUID FK | 产蛋记录 |
| hatch_date | DATE | 出壳日期 |
| chicks_count | INTEGER | 出壳幼鸽数 |
| notes | TEXT | |

### feeding_logs - 饲养日志表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| loft_id | UUID FK | 鸽舍 |
| logged_by | UUID FK | 记录人 |
| log_date | DATE | 日期 |
| feed_type | VARCHAR(100) | 饲料类型 |
| feed_amount_kg | DECIMAL | 用量(kg) |
| water_check | BOOLEAN | 饮水检查 |
| grit_check | BOOLEAN | 保健砂 |
| supplements | VARCHAR(200) | 添加剂 |
| notes | TEXT | 备注 |
| created_at | TIMESTAMP | |

### health_records - 健康记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pigeon_id | UUID FK | 鸽子 |
| checked_by | UUID FK | 检查人 |
| check_date | DATE | 日期 |
| spirit | VARCHAR(20) | good/fair/poor |
| droppings | VARCHAR(20) | normal/loose/abnormal |
| flying | VARCHAR(20) | good/fair/poor |
| weight_grams | DECIMAL | |
| notes | TEXT | |

### vaccine_records - 疫苗记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pigeon_id | UUID FK | 鸽子（可为空，表示整群） |
| loft_id | UUID FK | 鸽舍（群体免疫时使用） |
| vaccine_name | VARCHAR(100) | 疫苗名称 |
| vaccinated_date | DATE | 接种日期 |
| next_due_date | DATE | 下次到期日 |
| administered_by | UUID FK | 执行人 |
| batch_number | VARCHAR(50) | 批号 |
| notes | TEXT | |

### medication_records - 用药记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pigeon_id | UUID FK | 鸽子 |
| medication_name | VARCHAR(100) | 药品名 |
| dosage | VARCHAR(50) | 剂量 |
| start_date | DATE | 开始日期 |
| end_date | DATE | 结束日期 |
| reason | VARCHAR(200) | 原因 |
| administered_by | UUID FK | 执行人 |
| notes | TEXT | |

### sales - 销售记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| sale_type | VARCHAR(20) | pigeon/egg/meat |
| customer_id | UUID FK | 客户 |
| sale_date | DATE | 销售日期 |
| total_amount | DECIMAL | 总金额 |
| payment_status | VARCHAR(20) | paid/partial_paid/unpaid |
| notes | TEXT | |

### sale_items - 销售明细表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| sale_id | UUID FK | 销售单 |
| pigeon_id | UUID FK | 鸽子(可为空) |
| item_name | VARCHAR(100) | 品名 |
| quantity | INTEGER | 数量 |
| unit_price | DECIMAL | 单价 |

### purchases - 采购记录表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| purchase_type | VARCHAR(20) | feed/medicine/pigeon/supplies |
| supplier_id | UUID FK | 供应商 |
| purchase_date | DATE | 采购日期 |
| total_amount | DECIMAL | 总金额 |
| payment_status | VARCHAR(20) | |
| notes | TEXT | |

### purchase_items - 采购明细表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| purchase_id | UUID FK | 采购单 |
| item_name | VARCHAR(100) | 品名 |
| quantity | DECIMAL | 数量 |
| unit | VARCHAR(20) | 单位 |
| unit_price | DECIMAL | 单价 |

### inventory - 库存表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| item_name | VARCHAR(100) | 品名 |
| item_type | VARCHAR(20) | feed/medicine |
| current_stock | DECIMAL | 当前库存 |
| unit | VARCHAR(20) | 单位 |
| min_stock_alert | DECIMAL | 最低库存预警 |
| farm_id | UUID FK | 所属基地 |

### customers - 客户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| name | VARCHAR(100) | |
| phone | VARCHAR(20) | |
| email | VARCHAR(100) | |
| address | VARCHAR(500) | |
| notes | TEXT | |

### suppliers - 供应商表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| name | VARCHAR(100) | |
| contact_person | VARCHAR(50) | |
| phone | VARCHAR(20) | |
| email | VARCHAR(100) | |
| address | VARCHAR(500) | |
| supplier_type | VARCHAR(20) | feed/medicine/pigeon |
| notes | TEXT | |

### notifications - 通知表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| user_id | UUID FK | 接收用户 |
| title | VARCHAR(200) | 标题 |
| content | TEXT | 内容 |
| notification_type | VARCHAR(50) | vaccine_due/hatching/low_stock |
| related_id | UUID | 关联记录ID |
| is_read | BOOLEAN | 已读 |
| created_at | TIMESTAMP | |

### audit_logs - 操作审计表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| user_id | UUID FK | 操作用户 |
| action | VARCHAR(50) | create/update/delete |
| entity_type | VARCHAR(50) | 操作对象类型 |
| entity_id | UUID | 对象ID |
| detail | JSON | 变更详情 |
| ip_address | VARCHAR(45) | |
| created_at | TIMESTAMP | |

## 索引建议
- pigeons: ring_number(unique), cage_id, breed_id, status
- pairings: male_pigeon_id, female_pigeon_id, status
- feeding_logs: loft_id, log_date
- health_records: pigeon_id, check_date
- notifications: user_id, is_read, created_at
- sales: sale_date, customer_id
- purchases: purchase_date, supplier_id
