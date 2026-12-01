# 图与状态转移

本例用 Graph 展示节点转移与回环，内部阶段可继续组合。DSL 为表达示意，实际使用项目工具与契约。

## 1. 节点与转移就地阅读

```ts
graph("analysis", {
  prepare: step(prepare)
    .next("research"),

  // 研究内部流程在子图展开，父图保留阶段间的转移。
  research: subgraph(researchFlow)
    .next("analyze"),

  analyze: step(analyze)
    .next("verify")
    .when(qualityInsufficient, "research"),

  verify: step(verify)
    .next("publish")
    .when(verificationFailed, "repair"),

  repair: step(repair)
    .next("verify"),

  publish: step(publish),
})
```

节点就近展示行为、默认去向与条件偏离，节点间留白、行为与转移分行；Fluent 是一种实现方式。

节点内部继续展开完整行为，回环区分各次执行；执行观测与可靠记录见 [流程表达](flow-expression.md)。

本例 `.next()` 是没有条件命中时的默认去向，`.when()` 在节点完成后判断业务路由，执行异常另行处理。
没有自然默认路径时直接列出分支。

## 2. 用完整子图展开复杂度

- `researchFlow` 拥有完整研究行为及其输入输出、完成和失败契约；父层仍保留 `analyze → research` 的回环。
- 同一领域决策的转移可一起表达，混合多个业务层次时再提取子图，并保持决策依据、目标与副作用可追踪。

## 3. 明确转移契约

在已有 API 或新表达中确认：

- 起点、完成、等待和结束如何表示；
- 条件读取执行前还是执行后的状态，多个条件同时满足时如何选择；
- 没有条件命中、无默认路径时的行为，声明顺序是否有执行含义；
- 异常、超时、取消、重试与业务路由如何区分；
- 回环如何更新状态、终止或被取消；
- 若支持并发，依赖就绪、汇合、失败与资源清理如何处理。

这些语义由实际契约确定，关键约束用类型、接口或邻近注释表达。

## 4. 阅读结构与运行表示

- 底层可保留 nodes / edges，面向业务的表达让节点与相关转移局部可读；全局视图从同一事实来源生成。
- 调整后验证转移与数据依赖，重点覆盖条件重叠、失败和回环终止。
