# Module Organization

用两个场景区分：**需要立即表达的语义边界**，以及**随信息密度调整的内部细分**。

## 1. 命令系统：机制与成员从一开始分开

```text
commands/
├── index.ts                 # 选择成员并绑定依赖
├── contracts.ts             # 必要的共同契约
├── catalog.ts               # 发现、匹配、帮助与补全
├── dispatch.ts              # 公共执行协调
└── builtins/                # 可增长的内置命令集合
    ├── copy.ts              # 简单但完整的成员
    └── export/              # 内部有多个实质组成的成员
        ├── index.ts         # 定义与完整流程
        ├── markdown.ts
        └── html.ts
```

`commands/` 父层表达相对稳定的系统组成，`builtins/` 承载增长的具体命令。
即使只有少量命令也保留集合边界；必要组装或公共契约仍可随真实需求变化。
读整体看父层与组装，读管理规则看机制，读某个命令直接进入成员。

`copy.ts` 与 `export/` 都是完整成员，不必统一成目录。成员应集中元数据、参数解释和行为，
避免散成定义表、动作表和多层装配回调。外部动态命令可沿已有来源接入；别名不必另建成员。
此样例不要求普通模块都具备 catalog、dispatch 或独立契约文件。

## 2. 报告研究：完整能力先分层，内部细分看密度

```text
reports/
├── generate.ts
├── research/
│   ├── index.ts             # 研究流程与短小局部函数
│   ├── search-web.ts
│   └── search-database.ts
└── render.ts
```

`research/` 揭示报告的一项组成，并提供集中阅读和扩展的位置，不只是减少根目录文件。
内部只有少量组成时，不必立刻增加 `sources/`。来源增多、混排妨碍扫描时，再整理为：

```text
research/
├── index.ts
└── sources/
    ├── web.ts
    ├── database.ts
    ├── documents.ts
    └── archive.ts
```

这次展开的收益是降低当前层的信息密度，不是达到某个文件数阈值。
短小、局部使用且没有独立扩展预期的 `prepareQueries`、`mergeEvidence` 可留作同文件函数；
有实际独立职责或丰富实现时再拆分。**值得命名的步骤，不等于值得独立定位的成员。**

## 3. 显式组装能力，成员表达完整行为

外部协作在组装入口连接，成员保留完整行为。以下假设对话能力提供可复制文本，
已有异步 `pipeline` 依次传递结果并传播失败：

```ts
// commands/builtins/copy.ts
type CopyDependencies = {
  readConversation: (id: string) => Promise<string>
  writeClipboard: (content: string) => Promise<void>
}

export function createCopyCommand({
  readConversation,
  writeClipboard,
}: CopyDependencies) {
  const execute = pipeline(
    readConversation,
    writeClipboard,
  )

  return { name: "copy", execute }
}
```

```ts
// commands/index.ts，省略来自实际所属模块的导入。
const copy = createCopyCommand({
  readConversation,
  writeClipboard,
})

const builtins = [copy]
```

创建入口绑定依赖，执行入口表达行为；即使只有一个实现，这种区分也能说明协作关系。
使用普通依赖对象和显式成员数组，按实际需要选择创建函数、直接参数或现有闭包；
只传入成员所需能力，保留接收者绑定、资源所有权与生命周期。类型、常量和内部实现可正常导入。
展示内部流程时展开已绑定依赖后的组合，无需为每个子流程再建工厂。

日志后端在应用或运行时边界统一配置，成员可直接使用统一日志入口，执行关联字段由作用域提供。
日志无需随业务依赖逐层注入；可复用库或独立实例需要不同实现时，可在其边界注入。
业务事件规则归产生事实的成员，通用执行观测归执行边界，公共日志模块负责输出能力。

机制使用成员契约并承载共同规则，不能硬编码成员的领域行为；
复制命令使用对话和剪贴板能力，不因此接管它们的规则和状态。
阶段、策略、日志与局部控制的具体表达见 [Flow Expression](flow-expression.md)。目录层级不要求对应的转发函数。

## 4. 用变化检查边界

| 变化 | 自然修改位置 | 检查点 |
| --- | --- | --- |
| 新增内置命令 | 成员与必要组装 | 无关成员和机制不因增长被迫修改 |
| 扩充命令内部实现 | 对应文件或成员目录 | 不为对称调整其他成员外形 |
| 修改共同匹配规则 | catalog 及测试 | 不逐个修改成员的领域行为 |
| 增加研究来源 | 现有来源位置，必要时再分组 | 不牵连其他报告能力 |
| 修改日志格式或输出后端 | 日志适配与组装配置 | 不逐个修改业务事件的产生处 |
| 增加研究决策记录 | 对应研究行为 | 保持事件含义与业务判断就近，复用执行关联字段 |

真实契约变化可以跨模块传播，避免的是无关牵连。
纯定位问题可以只整理目录；职责分散时才需要收拢职责、依赖与入口。
测试关注成员行为、共同规则与必要的跨边界流程，而不只是旧文件是否消失。

## 5. 对象与配置：连续阅读，规则集中表达

### 普通字段映射直接赋值

以下示例中的消费者允许显式 `undefined`，字段按来源连续展示：

```ts
const message = {
  role: "user",
  content,
  intent: input.intent,
}
```

无需为可选字段逐项插入条件展开。标准 JSON 序列化会省略对象中值为 `undefined` 的属性；
如果这已满足出口契约，就不再清理。直接使用 JS 对象时，属性存在但值为 `undefined` 与属性缺席仍有区别；
启用 `exactOptionalPropertyTypes` 时，类型也需如实表达是否接受显式 `undefined`。

### 需要省略字段时，在数据边界集中筛选

另一种契约要求交给下游的普通对象不包含值为 `undefined` 的属性；多个字段共用此规则。
本例假设项目已采用 es-toolkit，直接使用其 `omitBy` 表达筛选：

```ts
import { omitBy } from "es-toolkit"

const payload = omitBy(
  {
    role: "user",
    content,
    intent: input.intent,
    locale: input.locale,
  },
  value => value === undefined,
)
```

对象负责呈现字段，谓词表达省略条件。直接使用工具，不再创建仅转发的 `cleanObject`。
本例只做浅层筛选，保留 `null`、`false`、`0` 和空字符串；嵌套数据与清空语义由各自契约决定。
过滤结果的类型也须满足消费者要求，不能用断言掩盖必填字段或值类型的不确定性。
单个字段有独立业务条件时，可就地条件赋值，不必把业务判断改造成全对象清理。

使用方式见 [es-toolkit omitBy](https://es-toolkit.dev/reference/object/omitBy.html)；
实施时核对项目版本的签名与筛选行为。

### 配置覆盖保留来源与优先级

以下配置示例独立于前面的字段省略契约。穿插展开既打断字段阅读，也隐藏覆盖顺序：

```ts
const config = {
  name: "export",
  ...defaults,
  timeout: 5000,
  ...userOptions,
  retries: 3,
}
```

`defaults` 可覆盖 name，`userOptions` 可覆盖 timeout，retries 由本处决定。
前移展开会改变优先级；应在配置解析处明确规则，不能按排版重排。

若契约是“基础配置 + 本处最终覆盖”，则写成：

```ts
const config = {
  ...baseOptions,

  name: "export",
  timeout: 5000,
  retries: 3,
}
```

**这不是上一例的等价重排。** 局部变体无需另建解析器。

跨模块组装显式选择所需能力与配置：

```ts
const exporter = createExporter({
  readDocument: services.readDocument,
  writeFile: services.writeFile,

  format: options.format,
  destination: options.destination,
})
```

能力函数须已绑定或不依赖 this。若下游接收契约明确的 `ExportOptions`，可整体传入，不必重抄字段。
配置解析应承担真实的优先级、缺省或校验规则，而非仅用 mergeConfig 藏起展开。

保留这些语义边界：

- `{ ...defaults, timeout: undefined }` 覆盖默认值，不等于未提供字段。
- `{ ...defaults, ...userOptions }` 是浅合并，嵌套对象整体替换。
- getter 和字段构造可能有副作用；最终值相同，不代表重排等价。

仅有阅读阻力属于偏好偏离；有具体失败路径才报告实际风险。清晰的局部展开不算缺陷。
