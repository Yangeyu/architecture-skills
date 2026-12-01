# 模块与对象

用命令系统展示职责、组装与调用，用研究模块和配置样本展示粒度与数据边界。

- [1. 命令集合与完整成员](#1-命令集合与完整成员)
- [2. 组装与外部协作](#2-组装与外部协作)
- [3. 研究能力与内部细分](#3-研究能力与内部细分)
- [4. 对象构造与配置覆盖](#4-对象构造与配置覆盖)
- [5. 从样本推演变化](#5-从样本推演变化)

以下均为假设案例，模块名称和组成不构成所有项目的固定目录模板。

## 1. 命令集合与完整成员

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

- `commands/` 展示稳定机制，`builtins/` 表达已明确会增长的成员集合。读整体看组装，读一个命令直接进入成员。
- `copy.ts` 与 `export/` 都集中元数据、参数解释和完整行为，内部复杂度不同，因此形态不同。
- 动态命令可沿已有来源接入；普通模块的目录按自身组成确定。

## 2. 组装与外部协作

- 本例省略导入：对话能力负责读取权限，catalog 提供 `findCommand`，异步 `pipeline` 依次传值并传播失败。
- 为突出协作关系，命令统一接收字符串、返回 `Promise<void>`；真实成员输入输出不同，应调整共同契约。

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
// commands/contracts.ts
export type Command = {
  name: string
  execute: (input: string) => Promise<void>
}

// commands/dispatch.ts
export function createDispatcher(commands: Command[]) {
  return {
    async execute(name: string, input: string) {
      const command = findCommand(commands, name)
      if (!command) throw new Error(`Unknown command: ${name}`)
      await command.execute(input)
    },
  }
}
```

```ts
// 应用组装入口，实例作用域依宿主环境确定。
const copy = createCopyCommand({
  readConversation: conversations.readText,
  writeClipboard: clipboard.writeText,
})

const commands = createDispatcher([copy])

// 业务调用处，使用组装后提供的 commands。
await commands.execute("copy", conversationId)
```

- 调用方提供对话 ID；组装入口选择依赖并注册成员；dispatch 使用 catalog 匹配后执行；copy 组织读取与写入，对话模块保留权限规则。
- 样本假设传入方法已绑定接收者，资源由宿主管理；当次身份和关联信息由隔离作用域提供，或按真实契约显式传入。

同一能力在不同边界上的角色可以变化：

| 场景 | 分工与判断 |
| --- | --- |
| copy 使用对话与剪贴板 | 它既是命令成员，也是外部能力的使用方，规则仍归各自所有者 |
| 报表模块内部使用命令系统 | 模块可绑定专属成员、管理实例并提供报表流程，组装位置与业务边界一致 |
| 每个调用点都配置执行器并复制权限判断 | 组装和规则外泄，应分别归回组装入口与对话模块；一行包装不能消除重复责任 |

调用方实际拥有的事务或资源仍通过契约控制。成员沿用统一日志，执行关联见 [流程表达](flow-expression.md)。

## 3. 研究能力与内部细分

```text
reports/
├── generate.ts
├── research/
│   ├── index.ts             # 研究流程与短小局部函数
│   ├── search-web.ts
│   └── search-database.ts
└── render.ts
```

`research/` 提供完整研究行为的阅读位置。来源增多、混排妨碍扫描时，再分组：

```text
research/
├── index.ts
└── sources/
    ├── web.ts
    ├── database.ts
    ├── documents.ts
    └── archive.ts
```

这里分组是为了降低阅读密度。局部的 `prepareQueries`、`mergeEvidence` 可留在同文件；
**值得命名的步骤，不等于值得独立定位的成员。**

对应的业务调用、依赖组装与内部阶段见 [流程表达](flow-expression.md#1-直接传值与参数关系)。

## 4. 对象构造与配置覆盖

### 4.1 普通字段映射直接赋值

以下示例中的消费者允许显式 `undefined`，字段按来源连续展示：

```ts
const message = {
  role: "user",
  content,
  intent: input.intent,
}
```

JSON 序列化会省略值为 `undefined` 的属性，此场景直接赋值即可。直接消费 JS 对象时，属性存在与缺席仍有区别；
启用 `exactOptionalPropertyTypes` 时，类型须表达是否接受显式 `undefined`。

### 4.2 需要省略字段时，在数据边界集中筛选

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

- 本例浅筛选并保留 `null`、`false`、`0` 和空字符串，结果类型仍需满足消费者契约。
- 单个字段的业务条件可就地表达；使用 [omitBy](https://es-toolkit.dev/reference/object/omitBy.html) 时核对项目版本。

### 4.3 配置覆盖保留来源与优先级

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

`defaults` 可覆盖 name，`userOptions` 可覆盖 timeout，retries 由本处决定；前移展开会改变这些优先级。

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

能力函数须已绑定或不依赖 this；契约明确的 `ExportOptions` 可整体传入。多来源优先级、缺省和校验在解析处落实。

保留这些语义边界：

- `{ ...defaults, timeout: undefined }` 覆盖默认值，不等于未提供字段。
- `{ ...defaults, ...userOptions }` 是浅合并，嵌套对象整体替换。
- getter 和字段构造可能有副作用；最终值相同，不代表重排等价。

是否需要改变表达取决于实际阅读阻力，合理局部展开可原样保留。

## 5. 从样本推演变化

| 变化 | 自然修改位置 | 检查点 |
| --- | --- | --- |
| 新增内置命令 | 成员与必要组装 | 无关成员和机制不因增长被迫修改 |
| 新增复制调用入口 | 新的业务调用处 | 复用已组装能力，不重复配置、初始化或对话权限规则 |
| 修改对话读取权限 | 对话模块及契约验证 | copy 和 dispatch 不维护同一规则；必要身份仍经执行契约提供 |
| 替换剪贴板实现 | 实现与应用组装 | 保持契约时业务调用不变，真实契约差异需显式处理 |
| 扩充命令内部实现 | 对应文件或成员目录 | 不为对称调整其他成员外形 |
| 修改共同匹配规则 | catalog 及测试 | 不逐个修改成员的领域行为 |
| 增加研究来源 | 现有来源位置，必要时再分组 | 不牵连其他报告能力 |
| 修改日志格式或输出后端 | 日志适配与组装配置 | 不逐个修改业务事件的产生处 |
| 增加研究决策记录 | 对应研究行为 | 保持事件含义与业务判断就近，复用执行关联字段 |

纯定位问题可只整理目录；职责分散时收拢相关实现。用成员行为、共同规则和跨边界流程检验调整收益。
