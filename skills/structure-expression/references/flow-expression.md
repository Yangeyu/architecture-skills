# 流程表达

本篇应用 `structure-expression` 的流程、数据与日志原则。按问题读取：

- [1. 直接传值与参数关系](#1-直接传值与参数关系)
- [2. 跨阶段数据与并发汇合](#2-跨阶段数据与并发汇合)
- [3. 策略与业务分支](#3-策略与业务分支)
- [4. 综合案例与逐层展开](#4-综合案例与逐层展开)
- [5. 局部控制与阅读边界](#5-局部控制与阅读边界)
- [6. 日志事实与执行观测](#6-日志事实与执行观测)
- [7. 落到实际工具](#7-落到实际工具)

各节沿报告生成展开，Context 一节展示同一业务入口的状态变体；局部发布和 Agent 循环另作控制流示例。

- 研究入口统一为 `research(topic) → EvidenceGroups`，其中 `EvidenceGroups` 是按 topic 分组的证据；查询准备、来源选择与证据合并归研究模块。
- 报告模块拥有分析和渲染，只绑定外部研究能力；业务调用为 `generateReport(input) → ReportOutput`。
- 下列 flow API 是表达示意，假设项目已有对应能力，并非本仓库提供的可直接导入实现。`pipeline` 依次等待阶段、传递实际返回值，失败停止后续阶段；类型与 API 按项目实现。

## 1. 直接传值与参数关系

当阶段只需要上一步结果及原始输入时，直接传值。分析与渲染在本例中是报告模块自己的同步业务函数，使用本模块定义或内部导入；本例没有要求外部替换它们：

```ts
function createReport({ research }: { research: Research }) {
  return function generateReport(input: ReportInput) {
    const report = pipeline(
      research,

      evidence => analyzeEvidence(evidence, input.requirements),
      analysis => renderReport(analysis, input.format),
    )

    return report(input.topic)
  }
}
```

组装入口选择外部来源实现，模块自己完成内部组成；下列 `createResearch` 与 `createDatabaseSearch` 在第 4 节展开：

```ts
// 宿主拥有这些外部资源，创建与释放按其真实生命周期处理。
const searchDatabase = createDatabaseSearch({ database })
const research = createResearch({ searchWeb, readWebCache, searchDatabase })
const generateReport = createReport({ research })

// 业务调用：提供本次输入，得到报告结果。
const output = await generateReport({ topic, requirements, format })
```

- 创建时绑定能力，执行时接收输入；闭包让 requirements 和 format 在使用处可见，空行区分研究与后续处理。
- 输入与能力签名按项目契约保留必要身份、取消等控制。内部步骤只有确需由外部选择时才成为依赖，不因命名为阶段就全部上交组装。

## 2. 跨阶段数据与并发汇合

如果渲染还需要附带原始证据，可将中间结果保存在本次执行的 Context 中。下面替换第 1 节的报告实现，研究契约与业务调用不变：

```ts
type ReportContext = {
  input: ReportInput
  evidence: EvidenceGroups | null
  analysis: Analysis | null
}

function createReport({ research }: { research: Research }) {
  async function collectEvidence(ctx: ReportContext) {
    ctx.evidence = await research(ctx.input.topic)
    return ctx
  }

  function analyze(ctx: ReportContext) {
    if (ctx.evidence === null) throw new Error("Evidence is required")
    ctx.analysis = analyzeEvidence(ctx.evidence, ctx.input.requirements)
    return ctx
  }

  function render(ctx: ReportContext): ReportOutput {
    if (ctx.evidence === null || ctx.analysis === null) throw new Error("Report is incomplete")

    return renderReportWithEvidence(ctx.analysis, ctx.input.format, ctx.evidence)
  }

  const report = pipeline(collectEvidence, analyze, render)

  return function generateReport(input: ReportInput): Promise<ReportOutput> {
    return report({ input, evidence: null, analysis: null })
  }
}
```

- 每次执行创建 Context，累积状态的阶段写负责的字段并返回同一对象；返回 void 会中断这种传值。最后的渲染阶段返回业务结果，调用者无需读取 Context。
- 本例用 null 表示阶段尚未完成，并在读取处检查；项目已有阶段类型时沿用。重试与回退按阶段契约处理残留状态。

研究内部若也需要跨阶段保留来源结果，可把第 4 节的来源收集展开为下列 Context 变体。这段位于研究的组装作用域内，复用已绑定的网络策略与数据库能力：

```ts
const collect = parallel(searchWebWithPolicy, searchDatabase)

async function collectSources(ctx: ResearchContext) {
  const [web, database] = await collect(ctx.queries)

  ctx.webEvidence = web
  ctx.databaseEvidence = database

  return ctx
}
```

- 本例 parallel 在全部成功后按声明顺序返回结果，任一路失败时不提交本组字段；结果数组需要显式写回 Context。
- 在途任务和外部副作用按真实工具契约处理；底层若使用 `Promise.all`，拒绝本身不会取消其他任务或回滚副作用。

## 3. 策略与业务分支

沿研究模块的网络来源展示单项策略。网络读取和缓存接收相同查询、返回相容证据；业务在策略处明确哪些错误可以回退：

```ts
const searchWebWithCache = withFallback(searchWeb, readWebCache, {
  shouldFallback: isTransientSearchError,
})
```

- 本例 isTransientSearchError 只接受约定的暂时性来源错误，不包含取消和权限错误；不匹配的错误及缓存失败继续传播。
- 多项策略见下一节的平直链；逐次或总体超时、尝试次数与在途操作均依实际契约。

业务路径与字段计算分开阅读：证据不足后补充检索用分支表达阶段关系；
标题的 `input.title.trim() || defaultTitle` 直接写在所属行为内，不增加流程工具。

## 4. 综合案例与逐层展开

- 这里展开第 1 节绑定的研究能力，始终接收主题、返回分组后的证据；内部查询与来源结果不暴露给报告调用方。
- 示例项目已采用 es-toolkit，已有如下 flow 能力；logger 是应用统一入口，本地导入路径为示意。
- 网络检索使用逐次超时、可恢复重试及缓存回退，数据库检索沿原契约执行：

```ts
import { groupBy, uniqBy } from "es-toolkit"
import { pipeline, parallel, branch, policy, tap } from "./flow"
import { logger } from "./logging"

function createResearch({ searchWeb, readWebCache, searchDatabase }: ResearchSources): Research {
  // 首轮与补充检索复用同一网络策略，条件由研究模块决定。
  const searchWebWithPolicy = policy(searchWeb)
    .timeout(5_000)
    .retry({ maxAttempts: 3, shouldRetry: isTransientSearchError })
    .fallback(readWebCache, { shouldFallback: isTransientSearchError })
    .build()

  return function research(topic: string) {
    const run = pipeline(
      prepareQueries,

      parallel(searchWebWithPolicy, searchDatabase),
      mergeEvidence,
      branch(needsMoreEvidence, {
        then: evidence => supplementEvidence(topic, evidence, searchWebWithPolicy),
        else: evidence => evidence,
      }),

      tap(evidence => logger.info({
        event: "research.evidence_collected",
        count: evidence.length,
      })),

      evidence => groupBy(evidence, item => item.topic),
    )

    return run(topic)
  }
}

function mergeEvidence([web, database]: [Evidence[], Evidence[]]) {
  // 本场景同一证据 ID 优先采用数据库版本。
  return uniqBy([...database, ...web], item => item.id)
}

function supplementEvidence(topic: string, evidence: Evidence[], search: Search) {
  const supplement = pipeline(
    (topic: string) => buildSupplementQueries(topic, evidence),
    search,

    // 已选中的证据保持优先级，补充检索只增加尚未出现的 ID。
    extra => uniqBy([...evidence, ...extra], item => item.id),
  )

  return supplement(topic)
}
```

`Evidence` 至少包含 id、topic。这里用工具函数收拢通用算法，让业务规则直接可见：

- [uniqBy](https://es-toolkit.dev/reference/array/uniqBy.html) 表达按 ID 去重，省去手工维护已见集合与结果数组；它保留首项，因此数据库证据排在前面是业务优先级，替换时必须保留。
- [groupBy](https://es-toolkit.dev/reference/array/groupBy.html) 表达按 topic 分组，省去手工创建分组容器和逐项追加；分组字段仍由业务决定。
- `mergeEvidence` 保留领域名称和来源优先级，有独立含义；直接分组可就地调用工具，无需再包一层同义函数。具体工具依项目已有能力、版本和契约选择。

此样例的执行前提：

- 两路检索接收同一查询，独立执行；汇合结果按来源对应给 mergeEvidence。
- build 返回阶段函数；网络单次尝试超时 5 秒，匹配的暂时性错误最多尝试 3 次，耗尽后用同一查询读缓存。
  取消、权限及缓存失败向外传播。超时是否中止在途任务须核对，不把 Promise 拒绝当作资源已清理。
- branch 只执行所选路径；补充查询使用原始主题和已有证据，新增结果遵守同一去重规则。一次补充不会隐式循环。
- tap 等待回调并保留原值，只记录已收集的证据事实；后续仍需分组。完整研究的成功、失败与耗时由第 6 节的边界观测负责。

继续进入数据库子流程：

```ts
function createDatabaseSearch({ database }: { database: DatabaseClient }) {
  return pipeline(
    buildDatabaseQuery,
    query => fetchDatabasePages(database, query),

    parseDatabaseRecords,
  )
}
```

- 数据库模块绑定客户端，自己拥有查询构造、分页和解析。进入 fetchDatabasePages 后用局部循环处理游标、退出与释放；若包含鉴权、补全等业务阶段，继续展开到具体操作。
- 命名子流程与拆文件分别按阅读价值判断。

## 5. 局部控制与阅读边界

综合案例的 pipeline 是第一层，parallel 与 branch 是第二层。把数据库流程内联会出现第三层，因此提取为完整的 searchDatabase，父层引用。
匿名函数中的控制仍计层，平直策略链和配置不额外计层。

普通控制流同样按完整行为组织。下面整理既有发布函数的深层筛选，保留逐份发布顺序与已清楚的单份执行链路：

```ts
async function publishReadyReports(reports) {
  for (const report of reports) {
    if (!report.ready) continue

    await publishReport(report)
  }
}

async function publishReport(report) {
  if (!canPublish(report)) return

  const rendered = await renderReport(report)
  await persistReport(rendered)
}
```

这是已就地可读的既有链路；展平保持逐份发布、判断与副作用顺序，以及 return、continue、break 的作用范围。

Agent 的重复可将完整的一次迭代作为阅读单元：

```ts
const agentExecution = loop(agentIteration, { until: completed })
```

agentIteration 内继续展开推理、工具调用、状态推进与完成判断，完整调用链可以多级展开。

## 6. 日志事实与执行观测

根据记录用途选择归属；需要哪些记录从业务或排障问题出发确定。

| 内容 | 放置位置 |
| --- | --- |
| 格式、级别、输出后端 | 应用或运行时日志配置 |
| 数量、事件含义与决策依据 | 产生事实的业务行为，或观察中间值的 tap |
| 耗时、执行状态与失败 | 有价值的操作边界，复用观察包装、钩子或 Span |
| runId、requestId、分支标签 | 运行入口建立作用域，记录时读取，分支独立扩展 |
| 必须持久化的操作记录 | 业务步骤或事务，承担交付与恢复契约 |
| 返回给用户的计算说明 | 计算结果，需要组合累积时可用 Writer |

沿用第 1 节的组装：为研究能力绑定观测，在报告请求入口建立关联；内部 logger 读取本次作用域：

```ts
import { observe, withLogContext } from "./logging"

const observedResearch = observe("research", research)
const generateReport = createReport({ research: observedResearch })

function runReport(input: ReportInput, runId: string) {
  return withLogContext({ runId }, () => generateReport(input))
}
```

- 本例 withLogContext 返回回调结果并隔离异步执行的关联字段，observe 与 logger 读取该作用域；组装只共享配置。
- 分支独立扩展标签，跨进程或消息边界显式传递关联信息。库需不同后端时可在边界注入；没有隔离作用域时可显式传递。

- tap 只观察成功值；完整耗时、失败与取消由执行边界观测，保留原结果或错误。策略外记录最终结果，策略内观察单次尝试；最终报告边界完整记录错误。
- 本例诊断失败由日志适配层处理，不覆盖业务结果；排队不等于可靠送达，缓冲与刷新依后端契约。
- 审批及审计交给事务或跨系统交付机制，计算解释随结果返回。

## 7. 落到实际工具

- 复用或替换工具时，核对本次涉及的传值、异步等待、策略作用域、错误、在途任务和清理语义，以及闭包生命周期。
- 新增回退、改变重试或并行属于行为变更；节点转移成为主要信息时参考 [图与状态转移](graph-expression.md)。
