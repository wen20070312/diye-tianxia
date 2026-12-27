# 《帝业：天下》改造方案与架构

## 一、原项目分析（srknzl/Webband，AGPL-3.0-or-later）

WebBand 是一款纯浏览器、零构建的《骑马与砍杀：战团》式 2D RPG，共约 38,500 行脚本：

| 文件 | 规模 | 职责 | 关键机制（摘要） |
|---|---|---|---|
| `app.js` | 13,166 行 | 核心与大地图 | `state` 单状态树；`FACTIONS`(5 国)、`LOCATIONS`(城镇/城堡/村庄)、`RIVERS/FORESTS`、`TROOP_TREES`(每国 3 线兵种树)、`ITEMS`(粮/贸易品/装备，带腐坏与市场供需)、`BAND_KINDS`(流寇/商队/狼群)；`advanceTime`/`dailyUpdate`；每日工资、粮耗、士气、繁荣度； `state.wars/warLog/allies/campaigns` 外交与战争；`Battle.autoResolve` 与实力比模型；围城三阶段（扎营/围困/强攻）；`Save`(localStorage 3 槽 + 自动存档)；`VERSION` 与迁移链 |
| `battle.js` | 4,854 行 | 实时战斗 | `DAMAGE_PACE`/`SWING_PACE` 节奏常量；`afterArmor` 单点护甲公式（斩/刺/钝）；单位 30/方波次增援；`ROUT_AT` 25% 溃逃；士气与主将；比武大会；Canvas2D 渲染与相机 |
| `nobles.js` | 1,695 行 | 领主与社交 | 23 领主 + 12 贵女；性格五维；关系 −100..100；求婚（兴趣值/情敌/嫁妆/婚礼）；宴会 |
| `quests.js` | 1,659 行 | 任务引擎 | 事件驱动 `Quests.emit(ev, data)` + 每日结算 |
| `lair.js` / `forge.js` / `crafts.js` | ~6,300 行 | 匪巢/锻造/手艺 | 独立的实时小游戏场景 |
| `map-art.js` / `map-gl.js` / `battle-gl.js` | ~3,000 行 | 像素美术与渲染层 | 程序化像素地图、城镇场景、人物头像；Canvas2D 与 PixiJS 双渲染 |
| `i18n.js` + `lang-*.js` | ~4,300 行 | 本地化 | 以土耳其语原文为 key，英/印尼语字典；不含中文 |

**结论**：
1. 原项目具备骑砍核心闭环（大地图探索→遭遇→实时战斗→战利品/俘虏→城镇市场→招兵升级→领主关系→封地→世界战争），但**没有**任何中国古代元素、中文、官爵/科举/皇权/藩王/多妻家族系统。
2. 其代码为土耳其语硬编码 + 巨型单文件 + PixiJS 双渲染层。若直接在其上"翻译 + 替换美术 + 新增 8 大系统"，改动面覆盖 90% 以上文件且大量系统无对应挂点，风险高于收益。
3. 因此本作采用 **"保留机制、重写引擎"** 的改造路线：以 WebBand 的机制与数值为蓝本（像素地图 + 实时战斗 + 队伍/城镇/领主/外交/围城/世界战争），用简体中文从零实现一套数据驱动的引擎，并把所有新增系统作为一等公民纳入同一 `state` 与每日模拟。

## 二、保留 / 修改 / 新增 对照表

| 模块 | 处置 | 说明 |
|---|---|---|
| 大地图探索、实时时间流逝 | 保留并重制 | 1600×1000 中国古代天下地图，程序化青绿山水/水墨底图；真实中国地理轮廓（黄河、长江、秦岭、太行、五岭…） |
| 队伍与兵种进阶 | 保留并重制 | 8 类基础兵种（乡勇/枪兵/刀盾兵/弓手/弩手/轻骑/铁骑/亲卫），战斗积累训练点升级 |
| 实时战斗 | 保留并重制 | Canvas2D 俯视实时战斗，玩家可控武将（WASD/摇杆 + 普攻/格挡/技能），部下 AI、阵型、士气、溃逃、箭矢投射、攻城破门；**最多可同时投入 2000 名士卒的大战场**（默认 2000，超出时按兵力比例征调参战） |
| 城镇/村庄/市场 | 保留并增强 | 州/郡/县三级行政区划；市场 12 种商品带库存与价格波动、特产、商队投资 |
| 招募/经济/粮食/士气 | 保留 | 城池与村庄招兵、商品腐坏、日薪、士气、繁荣度、治安 |
| 任务/比武/声望 | 保留并扩展 | 任务板 12 类任务；校场比武（实时战斗 1vN）；声望/功勋/道义三轨 |
| NPC 领主与外交 | 保留并升级 | 领主 AI 队伍（巡防/征讨/围城/支援/叛乱）；13 个可交互势力 |
| 围城/攻城/封地 | 保留并升级 | 围城（断粮/攻城）→ 实时攻城战（城墙、城门、箭塔）→ 占城入藩/自立/归公 |
| 婚姻/家族 | 修改为多妻家族制 | 正妻 1 + 侧室若干（均为成年架空政治联姻，有同意/拒绝/影响力）；子女成长、族谱、继承 |
| 官爵制度 | **新增** | 中央/地方/军事/宫廷/监察五类 30+ 官职与 6 等爵位；任命/考核/俸禄/贪腐/派系/升黜 |
| 科举制度 | **新增** | 乡试→会试→殿试，状元/榜眼/探花/进士/举人；NPC 与玩家同场，舞弊事件 |
| 皇帝与皇位 | **新增** | 5 条称帝路径；13 项皇权；朝廷界面 |
| 圣旨系统 | **新增** | 12 类圣旨；发布→执行→抗命/结果→入《起居注》 |
| 藩王/藩国 | **新增** | 8 大藩国；进贡/抗旨/削藩/叛乱/独立/争位 |
| 外交系统 | **新增** | 16 种外交动作；质子、联姻、互市、附庸、朝贡、共同讨伐 |
| 战败处置 | **新增** | 俘获领主/贵族后的 10 种处置与连锁后果 |
| 角色开局 | **新增** | 19 位可选角色（皇帝/8 藩王/朝堂重臣/沙场名将/外邦君主），接管原 NPC 身份与关系网；`D.ROLE_STARTS` |
| 作弊模式 | **新增** | 设置面板开关；自定义钱粮声望、六维、六艺与各兵种数量，附快捷增补 |
| 美术/UI | 全部重制 | 纯简体中文；中国古典卷轴/宣纸/朱砂/水墨风；程序化人物立绘、城阙插画、地图图标 |

## 三、大战场实现（2000 人同屏）

- **规模上限**：`Battle.MAX = 2000`，每场战斗参战总兵力默认上限 2000（双方合计）。超出时小的一方全额入场，余额归多的一方；兵力悬殊时（大的一方超过半数上限）按比例分摊。`opts.cap` 可限制小规模战斗（如比武）。
- **宏大战场**：`B.field = { w: 1800, h: 1300 }`（原 1100×900），`WALL_Y = 500`、`SIDE_PAD = 60`、城墙 `y=500`、城门居中 `820~980`；`makeGround` 纹理/树石数量按面积放大，四周以暗角柔化代替明显矩形框；缩放 `base = min(w/1080, h/820)`（手机 `w/540`）。野战两军区：我方 `yTop=800~1270`、敌方 `yTop=30~500`，前排相距 **300**；玩家位于我方前排后 30；攻城：攻方 `600~1270`、守方城内 `30~460`（弓手上墙 `486`）；比武用居中紧凑区（间距 120）。
- **密集方阵**：`fieldRects / formationSlot` 按战场类型（野战/攻城/守城/比武）划分两军战区，列数随战场宽度自适应，自动排布横列、错位、纵深，千人也保持整齐军阵。
- **超编大军**：`troopCounts / drawForce / drawReserve / remainingToOverflow` 按兵种计数分配——不超过 `LIMIT(2000)` 的部分按比例抽到前线（`startN`/`fieldCap`），再取最多 300 人为后备队（`reserve`，前线低于 72% 时以 5%/0.9s 补入），余者存入 `overflow`（留营未接战）；`updateHud` 与胜负统计显示全军。`endBattle`：胜利时 `reserve + overflow` 全员归队；败北时接战部队 ×0.35、留营大军 ×0.8 退走；撤退按 `opts.allies × 0.85`。胜负只以场上前线 + 后备队判定，避免万人战役无限续兵久拖不决。
- **战场地形**：`TER` 表（plain/road/forest/hill/water/marsh/paved：`spd/cav/take/atk/rng/noCharge`）；`buildTerrain(kind)` 生成与画面一致的 `B.terrains`（攻城：护城河 + 城门石桥/两座木桥 + 石板城 + 官道/驰道 + 2 丘陵 + 3 森林 + 泥沼；野战：河流 + 中央石桥 + 官道 + 3 丘陵 + 4 森林 + 2 泥沼）；`terrainAt(x, y)` 逐帧取当前地形（后列覆盖前列）。效果接入：`moveTo`/玩家移动/弓手后撤按 `spd ×（骑兵 cav）` 变速；`dmgTo` 按受击方 `take` 减伤或易伤、攻方 `atk`/`rng` 修正；`meleeHit` 中据守森林/水域/泥沼的骑兵冲锋失效；`updateUnit` 在水/沼/林不可发起冲锋；`makeGround` 调用 `drawTerrainPatch` 绘制水面波纹、木石桥、丘陵等高线、林冠、芦苇与石板街巷；`updateHud` 刷新 `#b-ter`（移动端置于指令栏下方），进入新地形时 `showMsg` 提示。
- **性能**：
  - 空间网格（`CELL = 68`）索引全部单位：索敌、分离、坚守射击均为 O(1) 邻域查询，避免 O(n²) 两两扫描；
  - 3 级细节：人数 > 220 启用简化小人（`drawBodyLod`），并按 0.84 / 0.7 / 0.62 / 0.56 缩放；> 1400 人时镜头再拉远，单帧仍保持流畅；
  - 箭矢（上限 700）与特效（上限 260）限流，避免弹幕堆积；
  - 实测（无头 Chromium 软件渲染）：2000 人混战 `update ≈ 2ms/帧`、`draw ≈ 19–31ms/帧`，整场约 1 分钟打完，手机视口（390×844）同样可跑。
- **大规模攻城**：城墙/城门耐久随守军规模缩放（`defN / 110`）；近战单位受城墙阻隔（不可隔墙互砍）；攻城方无同侧目标时自动沿墙根涌向城门合力撞门，破门后全军入城巷战；守军弓手分兵登城射杀城下。
- **守城战 / 驰援解围**：
  - `fieldRects('defend')`：守方（side 0）城内、攻方（side 1）城外，与 `'siege'` 相反；`B.wall.defSide = 0`，`wallHp = def0*0.7 + buildings.wall*40`；守方弓手按 `min(26, max(6, round(startN*0.06)))` 站上城墙（`y = WALL_Y - 14`）。
  - 围城状态：`s.siege = { by, partyId, days, need: 5, playerDefend? }`（`resolveSieges` 逐日推进，`atk > def*1.1` 时 `days += 1 + (atk > def*2 ? 0.5 : 0)`，断粮使守军日损 6%，`days >= need` 调用 `captureSite`）；玩家驻防的己方城池（`p.at === sid && sim.isMySite(s)`）置 `sg.playerDefend = true` 暂缓结算；离城后照常结算。NPC 围城抵达时若玩家在城，`arriveParty` 设 `S.paused = true; S.flags.underSiege = s.id`。
  - `sim.isMySite(s)`：`s.owner === P().faction || s.lordId === 'player'`；`main.frame` 检测 `S.flags.underSiege` → 弹「兵临城下」弹窗（坚守不出 / 开城迎战·`DT.Act.defendSite`）。
  - `A.defendSite({sid})`：校验己方、围城中、玩家在城（距 ≤40）→ `Battle.start({kind:'defend', wallHp, ...})`；`onEnd` 调 `sim.onBattleEnd({kind:'defend', siteId, partyId, enemyFaction, ...})`，战报「守城大捷 / 城破」；败北走 `captureIfPlayerLost` 并复位围城之师（`status='idle'; goal=null; tx/ty=原地`）。
  - `A.rescueSite({sid})`：校验己方、围城中、玩家距城 ≤80 → `launchPartyBattle(q, 'field', { rescueSiteId, title:'解围·城名', renown:12, merit:10 })`。
  - `onBattleEnd` 胜利分支：扫 `S.sites` 中 `sg.partyId === ctx.partyId && isMySite(s)` 者 → 解围（`s.siege = null`、`lifted = true`、声望 +8 功勋 +4、国史【解围】）；`lifted || ctx.kind === 'defend'` 且围城之师存活 → `softenTroops(q.troops, 0.12)` + `retreatParty(q)`（`status='idle'`、`goal={type:'home'}`、`retreatUntil = S.dayAbs + 10`、`tx/ty` 指回本城）；`partyDaily` 中 `retreatUntil` 未到期只回城不主动出兵。战报追加「· 围城已解」。
  - 围城之师被全歼 → `q.dead = true`，`status` 复位 `'idle'`，`respawnParty` 复活时同样复位，避免复活后残留围城状态。
- **村庄攻占**：
  - `panels.pSite`「兵戎相见」对 `s.type === 'cun'` 增加「攻占村庄」按钮（`data-act="attackSite"`），`siteModal` 在 `here && !mine && s.type === 'cun'` 时也提供「攻占村庄」；「劫掠村庄」（`raidSite`）保留。
  - `attackSite(s, 'siege')`：对村庄用 `doBattle({ kind:'field', title:'攻占 · 村名', ctx:{ kind:'siege', siteId, enemyFaction, ... } })`——战场为村口野战（无城墙，`B.opts.kind='field'`），胜利仍由 `onBattleEnd` 按 `ctx.kind==='siege'` 调 `captureSite` 占村（`s.owner = newOwner, s.lordId = 'player'`）。
  - `captureSite` 对村庄改置 `s.garrison = { militia: 10 }`（非城池的 72 人重兵）。
- **降国抉择（受降 / 灭国）**：
  - `captureSite` 中 `remain = sites.filter(owner === oldOwner && type !== 'zhai').length === 0` 时：`mineConquest = byPlayer && (newOwner === 'player' || ['emperor','ruler','prince'].includes(p.role))`。为真则写 `S.flags.fallenOffer = { faction, name, siteId, day }`（不立即灭国，国史【亡国】），否则保持原自动灭国（NPC 灭国、大燕臣属攻取、已有待决时兜底）。
  - `doBattle.onEnd`：`win && S.flags.fallenOffer` 时把战报正文并入 `A.fallOfferModal(reportBody)`（标题「降国待决 · 国名」，`dismiss:false`，两按钮「受降 · 其君臣为我所用」「灭国 · 绝其社稷」）。`main.frame` 每帧检测 `S.flags.fallenOffer && !DT.Battle.active && !UI.modalOpen()` → 再次 `fallOfferModal()`（Esc 关掉也会重弹）。
  - `A.fallChoice({ f, act })` → `sim.resolveFallen(fid, act)`（返回 `false` 以保留结果弹窗）：
    - 公共：撤去 `s.siege.by === fid` 的围城并复位围城队；`fid` 全部队伍标记 `dead`、`respawn = 0`；删除 `faction === fid` 的 `appointments`；清空旧 `post`。
    - `destroy`：`of.dead = true; of.type = 'destroyed'; of.destroyedBy = newFid`，声望 +8 功勋 +4，人物不归附。
    - `surrender`：`of.dead = true; of.type='destroyed'; of.surrenderedTo = of.mergedInto = newFid`。`ruler / official / general / prince` 且非玩家俘虏者：`faction = newFid, role = 'follower', post = '降臣', title = '', rank = 0`，记录 `formerFaction/formerRole/formerPost/formerTitle/isFallenRuler`，加入 `fam_player.members`；其余人众 `faction = newFid`（保留原 role）。若 `p.role === 'emperor'`，对玩家名下城市（按 `capital/zhou/jun/xian` 与刚占城优先）用 `assign()` 补缺：每城先授 `zhoumu/taishou/xianling`，再授 `cishi/juncheng/xiancheng`（每人至多一职，空缺才授）。另：国库 30% 入 `p.money`，`newFac.prestige +4`，声望 +15、功勋 +8、道义 +6，国史【受降】。
  - 结果弹窗 `A.fallChoice` 列出归降者（原身份 · 授职/降臣）、已授官职与后续提示（已称帝：去「朝堂 · 百官职官表」改任；未称帝：先为家臣，登基后可授官）。
  - 亡国清理：`partyDaily` 对 `F(q.faction)` 为 `dead/destroyed` 的残部直接清除（`dead, respawn=0`）；`respawnParty` 遇亡国势力返回 `dead, respawn=0` 不再复活。

## 四、角色开局与作弊模式

- **数据**：`D.ROLE_STARTS`（19 项）+ `D.ROLE_GROUPS`；每项含 `id/group/kind/key/tag/name/who/desc/site/money/food/cap/treasury/troops`，藩王带 `mergeParty:true`。
- **流程**：开局界面 `UI.startMode = 'origin' | 'role'`，选角色后 `DT.main.startGame('scholar', name, roleId)` → `world.create(seed, origin, name, roleStart)` → `applyRoleStart(S, P, rs, rawName)`。
  - `roleTarget(S, rs)` 定位目标 NPC：皇帝取 `dayan.rulerId`，藩王/君主取对应势力 `rulerId`，重臣/名将按 `appointments.office === rs.key` 查找；
  - `takeover(S, P, T)` 把目标的一切引用迁移到 `'player'`（任命、封地领主、势力 rulerId/heirId/offices、家族 headId/成员、他人亲属关系、人质），原人物置 `alive=false, role='late'`，返回其原统领的队伍；
  - 玩家继承属性/技能/性情/家族/妻妾子女/官职，姓名留空沿用本名；`emperor` 设 `title='皇帝', rank=9, role='emperor', playerReign`，`prince` 设 `title='X王', role='prince'`，`ruler` 设 `title/role='ruler'`；
  - 藩王合并亲卫队伍兵力；其余原属 NPC 队伍通过 `pickPartyLeader()` 另委同势力将领；玩家部曲上限加成 `P.extraCap = rs.cap`；驻地取 `rs.site`。
- **联动**：`sim.partyCap` 计 `extraCap`；`playerDaily` 给君主个人俸给与国库岁入；`familyDaily/giveBirth/marry/disposePrisoner/forceWedPlayer/inheritPlayer` 均改用 `p.familyId` 而非硬编码 `fam_player`；`vassalDaily/diploDaily` 对玩家亲政之国不做 AI 叛乱/宣战；`canClaim` 政变判定改为查 `appointments` 的 `office` 键；`fam_yan`（皇室）与燕国 `fam_yn` 家族 id 分离。
- **作弊**：`S.flags.cheat`；`pSystem` 页签 `cheat` 渲染开关与表单（`ch-money/ch-food/ch-renown/ch-prestige/ch-level/ch-morale/ch-hp/ch-merit/ch-honor`、`ch-cap` 统兵规模、`ch-attr-*`、`ch-skill-*`、`ch-troop-*`）；`A.cheatApply` 写入玩家并同步 `p.inv`、`p.partyCap`，其中 `ch-cap` 以 `p.extraCap = 设定上限 − sim.partyCapBase()` 生效（`sim.partyCap = partyCapBase() + extraCap`）；上限：银两/粮草 9×10¹⁴、单兵种 999 万；`A.cheatQuick` 提供 money/food/renown/allmax/army/cap 快捷增补；`UI.updateTop` 追加「作弊」标记，亿级以上数值缩写为「X.XX 亿 / 万亿」。

## 四·附、地图渲染与势力涂色板块

- `Map.build()` 生成三层离屏画布：`base`（海面、陆地底色、大区风貌、沙石点）→ `terr`（势力涂色板块）→ `relief`（森林、山脉、湖泊、河流、官道、海岸线、纸纹），渲染时按 `base → terr → relief` 叠放，使色块不遮盖山水地貌。
- `Map.buildTerr()`：把每个非「贼」据点作站点，在 400×250 网格（`TCELL=4`）上逐格求最近据点归属势力（加权 Voronoi 近似），低分辨率着色后平滑放大到 1600×1000，整体 α=0.55，并裁剪在陆地多边形内；相邻不同势力的格边合并成一条路径，先描米色衬底（4px, α0.5）再描深墨国界线（1.8px, α0.9）。
- 版图动态：`terrKey(S)` 为全部据点 `owner` 签名；`Map.render` 每 500ms 检查一次，签名变化即调用 `buildTerr()` 重绘（攻城易主、藩王自立、玩家建国均即时反映）。
- **地图队伍与围城标记**：
  - `partyRing(q)`（导出为 `M.partyRing`）：关系描边色——草寇 `#ff7a55`、商队 `#ead58e`、我方/附庸 `#ffe6a8`、交战 `#ff5a44`、中立 `#d9d2c0`。
  - `drawParty`：缩放 `k = clamp(1.2/zoom, 0.9, 1.55)`、`kk = clamp(1.16/zoom, 0.92, 1.35)`；势力色圆徽 + 更大旗面 + 兵力牌（任何缩放都显示，带关系色边框）；敌军/草寇加红色脉冲警示圈，围城之师旗上打交叉刀。
  - `drawPartyTag`（第二遍绘制）：名号仅在 `zoom ≥ 0.55` 时显示——围城之师/草寇必显（可向上避让 3 档），其余仅 `n ≥ 300` 的大军显示且遇挤让位（`placeRect(..., skip=true)` 返回 null 则不绘）。
  - `drawPlayer`：缩放 `k = clamp(1.26/zoom, 0.95, 1.7)`；金色脉冲光晕 + 势力色圆徽 + 「我」字大旗 + 行军箭头；名牌「某某（我）」与「兵 N」恒显并最后绘制（覆盖其他标签，始终紧贴玩家）。
  - 围城标记：脉冲红圈 + 交叉刀剑 + 「X军围城 · 我方」牌（字体 `12.5/zoom`，随缩放自适应）。
  - 标签避让：`_occ / occAdd / occHit / placeRect`，每帧 `M.render` 开头清空；绘制顺序 = 城名（`drawSite`）→ 围城牌 → 队伍兵力牌（碰撞可下移 2 档）→ 队伍名号 → 玩家名牌/兵力牌，使文字牌不互相遮盖。
  - 命中判定 `M.partyAtScreen` 半径 17；`M.siteAtScreen` 随 `zoom < 0.7` 放大半径。

## 五、统一数据模型（`state`）

```
state = {
  dayF, day, hour, year,  // 时间（1 年 12 月、1 月 30 日）
  pid: 'player',
  chars: { id: Char }     // 全部人物（玩家、皇帝、官员、藩王、领主、平民、家属）
  families: { id: Family }
  factions: { id: Faction }   // 大晏(central)、8 藩(vassal)、北狄/东夷/西羌(foreign)、西域、南蛮、贼
  sites: { id: Site }         // 90+ 据点：京师/州城/郡城/县/镇/村/关/港/渡/外邦王庭/匪寨
  parties: [Party]            // 领地领主军、藩王亲军、流寇、商队
  offices: { key: holderId|null }  // 官职占用表（含地方职位的 site）
  edicts: [Edict]
  exam: { ... }               // 科举届次与榜单
  diplo: { 'a|b': { status, since, ... } }
  sites[id].siege = { by, partyId, days, need, playerDefend? }  // 围城（无围城时为 null）
  flags.fallenOffer = { faction, name, siteId, day } | null       // 待决的亡国（受降 / 灭国，处理完清空）
  quests: { offers, active, done }
  wars/campaigns/caravans/princes...
  chronicle: [{day, text, kind}]   // 起居注/大事记
  inbox: [{day, text, kind}]       // 未读消息
  flags, cooldowns
}
```

所有系统只读写这一个 `state`，存档即 `localStorage` 序列化。

## 六、目录结构

```
index.html        单页骨架
css/style.css     中国古典 UI 主题（宣纸/墨/朱砂/金）
js/core.js        工具、种子随机、姓名生成、消息队列
js/data.js        地理/势力/兵种/商品/官职/爵位/圣旨/事件静态数据
js/world.js       世界生成、人物/家族生成、初始局势
js/sim.js         每日模拟：经济、AI、外交、官爵、科举、圣旨、藩王、家族、继承、任务
js/battle.js      实时战斗（野战/攻城/比武）引擎与渲染
js/map.js         大地图渲染、相机、移动与遭遇
js/ui.js          UI 框架、程序化立绘、顶栏、开局界面
js/panels.js      各功能面板（据点/人物/队伍/家族/朝廷/科举/外交/任务/系统）
js/act.js         玩家动作与结果结算
js/main.js        启动、主循环、输入、存档
```

## 七、开发阶段

1. 静态数据与地图 → 2. 世界生成 → 3. 每日模拟与各系统逻辑 → 4. 实时战斗 → 5. 地图与 UI 面板 → 6. Node 逻辑测试 + Playwright 端到端测试 → 7. 部署 GitHub Pages。
