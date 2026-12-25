# 应用元数据 Schema（apps/<key>/app.json）

```jsonc
{
  "key": "redis",                 // 唯一标识（小写字母、数字、-）
  "name": "Redis",                // 展示名
  "description": "内存缓存",       // 一句话描述
  "category": "数据库",            // 分类：Web / 数据库 / 工具 ...
  "homepage": "https://redis.io", // 可选
  "keywords": ["cache"],          // 可选，搜索用
  "params": [                     // 安装表单参数（顺序即表单顺序）
    {
      "key": "HOST_PORT",         // 占位符名（compose.yaml 中 ${HOST_PORT}）
      "label": "主机端口",
      "kind": "text",             // text | password | select | readonly
      "default": "6379",          // 可选默认值
      "options": [],              // select 类型的可选项
      "hint": null,               // 可选提示文案
      "readonly": false,          // 只读展示字段（不写入 .env）
      "required": true
    }
  ],
  "compose": "compose.yaml"       // 模板文件名（相对应用目录）
}
```

compose.yaml 中只允许出现 `${PARAM_KEY}` 占位符（PARAM_KEY 必须在 params 中定义），
安装方负责将值写入项目 `.env` 供 docker compose 解析。
