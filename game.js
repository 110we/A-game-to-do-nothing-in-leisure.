(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const hosts = [
    {name:"training-gateway",ip:"SIM-NET-01",role:"训练网关",os:"ZT Gateway 1.0",services:["HTTP 模拟服务","SSH 模拟入口"],note:"靶场入口节点。用于学习网络边界与服务识别。",risk:"默认配置说明不完整",fix:"建立清晰的管理入口清单，限制管理面访问并启用强认证。"},
    {name:"lab-web",ip:"SIM-NET-02",role:"教学网站",os:"ZT Linux 1.0",services:["HTTP 模拟服务 : 8080","教学 API : 9000"],note:"剧情靶机。存在一个故意设置的教学配置缺陷。",risk:"教学用调试页面未关闭",fix:"关闭生产环境调试页面，移除诊断信息，并在部署流程中加入配置检查。"},
    {name:"lab-db",ip:"SIM-NET-03",role:"练习数据库",os:"ZT Data 1.0",services:["数据库模拟端口 : 5432"],note:"仅在剧情中提供虚构数据，不保存真实个人信息。",risk:"练习环境访问策略过宽",fix:"使用最小权限账户、网络分区和访问审计。"},
    {name:"defense-node",ip:"SIM-NET-04",role:"防御日志中心",os:"ZT Monitor 1.0",services:["日志模拟服务"],note:"查看模拟事件与安全日志。",risk:"无已知教学漏洞",fix:"持续监控、集中留存日志并定期演练响应流程。"}
  ];
  const missions = [
    {id:"welcome",title:"任务 01 · 认识终端",desc:"打开 help，了解训练终端提供的命令。",hint:"输入 help",xp:20},
    {id:"map",title:"任务 02 · 认识靶场",desc:"查看虚构网络拓扑，认识各个节点。",hint:"输入 map",xp:20},
    {id:"scan",title:"任务 03 · 信息收集",desc:"对游戏内靶场执行模拟侦察。",hint:"输入 scan",xp:30},
    {id:"connect",title:"任务 04 · 建立连接",desc:"连接教学网站 lab-web。",hint:"输入 connect lab-web",xp:30},
    {id:"inspect",title:"任务 05 · 服务识别",desc:"检查当前主机的模拟系统与服务信息。",hint:"输入 inspect",xp:30},
    {id:"audit",title:"任务 06 · 安全审计",desc:"运行教学安全审计，识别配置问题。",hint:"输入 audit",xp:40},
    {id:"exploit",title:"任务 07 · 验证发现",desc:"在虚构靶机中验证教学缺陷。",hint:"输入 exploit",xp:50},
    {id:"defend",title:"任务 08 · 修复与复盘",desc:"阅读修复建议，完成安全闭环。",hint:"输入 defend",xp:50}
  ];
  const fresh = () => ({xp:0,completed:[],scanned:false,current:null,inspected:false,audited:false,verified:false,defended:false,evidence:[]});
  let state;
  try { state = {...fresh(), ...JSON.parse(localStorage.getItem("zero-trace-save") || "{}")}; } catch { state = fresh(); }
  const save = () => { try { localStorage.setItem("zero-trace-save", JSON.stringify(state)); } catch {} render(); };
  const level = () => Math.floor(state.xp / 100) + 1;
  const rank = () => level() < 2 ? "网络学徒" : level() < 3 ? "初级分析员" : level() < 4 ? "安全研究员" : level() < 5 ? "渗透测试员" : "安全专家";
  const print = (text, kind="") => {
    const p = document.createElement("p"); p.className = "line " + kind; p.textContent = text;
    $("output").appendChild(p); $("output").scrollTop = $("output").scrollHeight;
  };
  const complete = (id) => {
    if (state.completed.includes(id)) return;
    const m = missions.find(x => x.id === id); if (!m) return;
    state.completed.push(id); state.xp += m.xp;
    print("✓ 任务完成：" + m.title + "  +" + m.xp + " XP", "success");
    print("经验值已更新。继续保持：先观察，再验证，最后修复。", "system");
    save();
  };
  const help = () => {
    print("ZERO TRACE / 本地模拟终端", "system");
    print("help                 查看帮助");
    print("教程                 查看新手教程");
    print("status               玩家等级与经验");
    print("map                  查看虚构靶场拓扑");
    print("scan                 侦察游戏内靶场");
    print("connect <主机名>     连接虚构主机");
    print("inspect              查看当前主机信息");
    print("audit                执行模拟安全审计");
    print("exploit              验证剧情靶场中的教学缺陷");
    print("loot                 查看任务证据");
    print("defend               查看修复建议并完成复盘");
    print("missions             查看任务列表");
    print("clear                清空终端显示");
    print("提示：本终端只识别游戏命令，不执行操作系统命令，也不连接外部网络。");
    complete("welcome");
  };
  const showMap = () => {
    print("虚构训练网络 / SIMULATED RANGE", "system");
    hosts.forEach(h => print("[" + h.ip + "]  " + h.name + "  —  " + h.role));
    print("以上为游戏内部节点，不是真实 IP 地址。");
    complete("map");
  };
  const scan = () => {
    print("开始模拟侦察……", "system");
    hosts.forEach((h,i) => print("发现节点 " + (i+1) + ": " + h.name + " [" + h.ip + "]"));
    print("侦察结束：发现 " + hosts.length + " 个虚构节点。没有发送任何网络数据包。", "success");
    state.scanned = true; complete("scan"); save();
  };
  const connect = (name) => {
    const h = hosts.find(x => x.name === name);
    if (!h) { print("未找到该节点。请先输入 map 查看可用主机名。", "error"); return; }
    state.current = h.name; state.inspected = false; state.audited = false;
    print("已进入虚构节点：" + h.name + " / " + h.role, "success");
    print("会话类型：LOCAL GAME SESSION（本地游戏会话）", "system");
    if (h.name === "lab-web") complete("connect");
    save();
  };
  const currentHost = () => hosts.find(x => x.name === state.current);
  const inspect = () => {
    const h = currentHost();
    if (!h) { print("当前没有连接主机。先执行：connect lab-web", "warn"); return; }
    print("主机：" + h.name + " / " + h.role, "system");
    print("系统：" + h.os);
    print("模拟服务：" + h.services.join("；"));
    print("说明：" + h.note);
    state.inspected = true; if (h.name === "lab-web") complete("inspect"); save();
  };
  const audit = () => {
    const h = currentHost();
    if (!h) { print("请先连接教学主机：connect lab-web", "warn"); return; }
    if (h.name !== "lab-web") { print("本章节审计目标是 lab-web。请切换到教学网站节点。", "warn"); return; }
    if (!state.inspected) { print("请先 inspect 了解主机，再开展审计。", "warn"); return; }
    print("执行本地模拟安全审计……", "system");
    print("检查项 1：服务清单……完成");
    print("检查项 2：调试配置……发现一项教学缺陷", "warn");
    print("检查项 3：访问控制……需要进一步验证");
    print("审计结论：发现调试页面配置风险。尚未进行验证。", "success");
    state.audited = true; complete("audit"); save();
  };
  const exploit = () => {
    const h = currentHost();
    if (!h || h.name !== "lab-web") { print("请连接本章节指定的虚构靶机：connect lab-web", "warn"); return; }
    if (!state.audited) { print("需要先完成 audit。请遵循任务流程。", "warn"); return; }
    if (state.verified) { print("该教学缺陷已经验证。可以输入 defend 查看修复建议。", "system"); return; }
    print("启动剧情验证模块……", "system");
    print("模拟结果：教学调试页面暴露了虚构诊断信息。", "success");
    print("验证范围：仅限 ZERO TRACE 内置样例数据。未执行真实漏洞利用。");
    state.verified = true; state.evidence.push("lab-web：调试配置风险已在模拟环境验证");
    complete("exploit"); save();
  };
  const defend = () => {
    const h = currentHost();
    if (!state.verified || !h || h.name !== "lab-web") { print("请先完成 lab-web 的模拟验证，再进行修复复盘。", "warn"); return; }
    print("防御建议 / REMEDIATION", "system");
    print("1. 关闭生产环境调试页面。");
    print("2. 移除诊断响应中的内部信息。");
    print("3. 在部署流水线中加入安全配置检查。");
    print("4. 修复后重新审计，并保留变更记录。");
    print("复盘：发现问题只是开始；修复、复测和记录才构成完整闭环。", "success");
    state.defended = true; complete("defend"); save();
  };
  const showMissions = () => {
    missions.forEach((m,i) => print((state.completed.includes(m.id) ? "[完成] " : "[待完成] ") + m.title + " — " + m.hint, state.completed.includes(m.id) ? "success" : ""));
    print("进度：" + state.completed.length + " / " + missions.length);
  };
  const run = (raw) => {
    const input = raw.trim(); if (!input) return;
    print("trainee@zerotrace:~$ " + input, "command");
    const parts = input.split(/\s+/); const cmd = parts[0].toLowerCase(); const arg = parts[1];
    switch (cmd) {
      case "help": case "?": help(); break;
      case "教程": case "tutorial":
        print("欢迎来到 ZERO TRACE。你是一名刚进入网络安全领域的学徒。", "system");
        print("训练路线：help → map → scan → connect lab-web → inspect → audit → exploit → defend");
        print("每一步都在虚构离线靶场中完成。真实网络安全工作必须先获得明确授权。");
        break;
      case "status":
        print("身份：" + rank() + " | 等级：LV." + level() + " | 经验：" + state.xp + " XP", "success");
        print("任务：" + state.completed.length + "/" + missions.length + " | 当前节点：" + (state.current || "未连接"));
        break;
      case "map": showMap(); break;
      case "scan": scan(); break;
      case "connect": if (!arg) print("用法：connect <主机名>，例如 connect lab-web", "warn"); else connect(arg); break;
      case "inspect": inspect(); break;
      case "audit": audit(); break;
      case "exploit": exploit(); break;
      case "defend": defend(); break;
      case "loot":
        if (!state.evidence.length) print("暂无证据。完成剧情验证后，证据会显示在这里。", "warn");
        else state.evidence.forEach(e => print("证据： " + e, "success"));
        break;
      case "missions": showMissions(); break;
      case "clear": $("output").textContent = ""; break;
      default: print("未知命令：" + parts[0] + "。输入 help 查看可用命令。", "error");
    }
  };
  const render = () => {
    $("level").textContent = level(); $("rank").textContent = rank();
    $("xpBar").style.width = (state.xp % 100) + "%";
    $("xpText").textContent = (state.xp % 100) + " / 100 XP";
    $("missionCount").textContent = state.completed.length + " / " + missions.length + " 完成";
    $("missionList").innerHTML = missions.map((m,i) => {
      const done = state.completed.includes(m.id);
      return '<article class="mission ' + (done ? "done" : "") + '"><div class="mission-icon">' + (done ? "✓" : String(i+1).padStart(2,"0")) + '</div><div><h3>' + m.title + '</h3><p>' + m.desc + '</p><small>' + (done ? "已完成" : m.hint + " · 奖励 " + m.xp + " XP") + '</small></div></article>';
    }).join("");
    $("mapNodes").innerHTML = hosts.map(h => '<article class="node"><strong>' + h.name + '</strong><code>' + h.ip + '</code><small>' + h.role + (state.current === h.name ? " · 当前连接" : "") + '</small></article>').join("");
    $("profileStats").innerHTML = [
      ["当前等级","LV." + level()],["累计经验",state.xp + " XP"],["完成任务",state.completed.length + " / " + missions.length],
      ["发现节点",state.scanned ? hosts.length : "未侦察"],["验证发现",state.verified ? "1 项" : "0 项"],["修复复盘",state.defended ? "已完成" : "待完成"]
    ].map(x => '<div class="stat"><span>' + x[0] + '</span><strong>' + x[1] + '</strong></div>').join("");
  };
  $("commandForm").addEventListener("submit", e => { e.preventDefault(); const v = $("commandInput").value; $("commandInput").value = ""; run(v); });
  document.querySelectorAll("[data-cmd]").forEach(b => b.addEventListener("click", () => run(b.dataset.cmd)));
  document.querySelectorAll(".nav").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".nav").forEach(n => n.classList.toggle("active", n === b));
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + b.dataset.panel));
    if (b.dataset.panel === "missions" || b.dataset.panel === "map" || b.dataset.panel === "profile") render();
  }));
  $("clearBtn").addEventListener("click", () => $("output").textContent = "");
  $("resetBtn").addEventListener("click", () => {
    if (!confirm("确定重置所有 ZERO TRACE 本地进度吗？此操作不可撤销。")) return;
    state = fresh(); save(); $("output").textContent = "";
    print("存档已重置。欢迎重新开始训练，输入 教程 获取指引。", "system");
  });
  render();
  print("ZERO TRACE / 零号轨迹 v0.1.0", "success");
  print("隔离训练环境已就绪。没有连接外部网络。", "system");
  print("输入 教程 开始第一课，或输入 help 查看命令。");
  if (state.completed.length) print("已读取本地存档：完成 " + state.completed.length + " 项任务。", "success");
})();