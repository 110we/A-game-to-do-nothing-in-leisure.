import { CyberRange3D } from './scene3d.js';
import { ACADEMY_LESSONS, QUIZZES, MAN_PAGES, GLOSSARY } from './academy.js';
import { PRACTICE_LABS, getPracticeLab } from './practice-labs.js';

const STORAGE_KEY = 'zerotrace_3d_complete_v1';

// Lightweight Web Audio API Cyber SFX (zero external files)
class CyberSFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }
  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  play(freq = 520, duration = 0.08, type = 'sine', gainVal = 0.06) {
    const ctx = this._ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }
  scan() { this.play(420, 0.14, 'triangle', 0.07); setTimeout(() => this.play(680, 0.16, 'sine', 0.05), 80); }
  ok() { this.play(580, 0.09, 'sine', 0.06); setTimeout(() => this.play(860, 0.12, 'sine', 0.06), 70); }
  warn() { this.play(220, 0.18, 'sawtooth', 0.05); }
  alert() { this.play(180, 0.25, 'square', 0.06); setTimeout(() => this.play(140, 0.25, 'square', 0.06), 160); }
}

const sfx = new CyberSFX();

const RANKS = [
  { level: 1, name: '网络学徒', xp: 0 },
  { level: 2, name: '见习侦察员', xp: 120 },
  { level: 3, name: '安全分析师', xp: 300 },
  { level: 4, name: '内网渗透员', xp: 550 },
  { level: 5, name: '红蓝对抗专家', xp: 880 },
  { level: 6, name: '零号架构师', xp: 1300 },
];

const INITIAL_HOSTS = [
  {
    id: 'localhost',
    zone: 'LOCAL',
    label: '训练终端',
    ip: '10.0.0.1',
    role: 'player',
    os: 'ZeroTrace OS 3D v1.0',
    pos: [0, 0.2, 6.8],
    visibleByDefault: true,
    discovered: true,
    audited: false,
    exploited: false,
    defended: true,
    services: ['sim-shell (本地模拟引擎)'],
    vuln: null,
    loot: null,
    defense: '本地训练终端已启用最小权限隔离。',
    files: {
      'briefing.txt': '【行动简报】\n目标：在完全离线的三层虚构靶场（DMZ -> CorpNet -> Core Vault）中完成侦察、审计、验证与防御加固。\n提示：注意右上角 IDS 告警追踪值，必要时使用 stealth 和 clear-logs。',
    },
  },
  // Chapter 1: DMZ
  {
    id: 'gateway-01',
    zone: 'DMZ',
    label: '边界网关',
    ip: '10.0.1.1',
    role: 'gateway',
    os: 'EdgeOS 4.2 (模拟)',
    pos: [0, 0.4, 2.2],
    visibleByDefault: true,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['22/tcp ssh-sim', '80/tcp status-panel'],
    vuln: 'SSH 服务版本横幅暴露（CWE-200，低危；默认口令已禁用）',
    loot: 'FLAG{DMZ_GATEWAY_01} — DMZ 路由表',
    defense: '隐藏 SSH 版本横幅，保留密钥认证并限制管理端口来源 IP。',
    files: {
      'routes.conf': 'DMZ_SUBNET=10.0.1.0/24\nHOSTS=web-portal(10.0.1.10), mail-relay(10.0.1.15)\nNEXT_HOP=10.0.2.0/24 (CorpNet)',
      'flag.txt': '[需验证权限] FLAG{DMZ_GATEWAY_01}',
    },
  },
  {
    id: 'web-portal',
    zone: 'DMZ',
    label: '企业门户',
    ip: '10.0.1.10',
    role: 'web',
    os: 'Alpine Sim 3.19',
    pos: [-4.6, 0.5, 2.0],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['443/tcp https-portal'],
    vuln: '响应头暴露框架小版本信息（CWE-200，低危；调试控制台已关闭）',
    loot: 'FLAG{DMZ_WEB_02} — 门户配置快照',
    defense: '移除框架版本响应头，保持调试路由关闭并限制反向代理来源。',
    files: {
      'app.env': 'AUTH_ENDPOINT=http://auth-api.corp.local:3000\nDEBUG_MODE=false
EXPOSE_VERSION_HEADER=true',
      'flag.txt': '[需验证权限] FLAG{DMZ_WEB_02}',
    },
  },
  {
    id: 'mail-relay',
    zone: 'DMZ',
    label: '邮件中继',
    ip: '10.0.1.15',
    role: 'web',
    os: 'PostfixSim 3.8',
    pos: [4.6, 0.5, 2.0],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['25/tcp smtp-sim', '587/tcp submission'],
    vuln: '一个旧子域 SPF 策略记录不完整（低危；邮件中继已限制）',
    loot: 'FLAG{DMZ_MAIL_03} — 运维交接备忘录',
    defense: '补齐旧子域 SPF 记录，并持续执行 DKIM/DMARC 对齐检查。',
    files: {
      'memo.txt': '运维提醒：内网 CI 构建机 ci-runner 已上线，请勿在构建脚本中硬编码凭据。',
      'flag.txt': '[需验证权限] FLAG{DMZ_MAIL_03}',
    },
  },
  // Chapter 2: CorpNet
  {
    id: 'auth-api',
    zone: 'CorpNet',
    label: '认证中心',
    ip: '10.0.2.20',
    role: 'web',
    os: 'NodeSim 20 LTS',
    pos: [-5.2, 0.7, -3.5],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['3000/tcp auth-api', '9090/tcp metrics'],
    vuln: 'JWT 时钟偏差容忍窗口偏宽（低危；签名算法白名单已启用）',
    loot: 'FLAG{CORP_AUTH_04} — 只读审计令牌',
    defense: '将时钟偏差窗口收紧至合理范围，保留算法白名单并定期轮换密钥。',
    files: {
      'jwt.config': 'ALLOWED_ALGS=RS256\nCLOCK_SKEW=300\nCORE_VAULT_HOST=vault-db (10.0.9.99)',
      'flag.txt': '[需验证权限] FLAG{CORP_AUTH_04}',
    },
  },
  {
    id: 'ci-runner',
    zone: 'CorpNet',
    label: '构建节点',
    ip: '10.0.2.35',
    role: 'web',
    os: 'DebianSim 12',
    pos: [0, 0.7, -3.5],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['8081/tcp runner-api', '22/tcp ssh-sim'],
    vuln: '构建日志保留非敏感作业编号（CWE-532，低危；令牌已脱敏）',
    loot: 'FLAG{CORP_CI_05} — 部署流水线清单',
    defense: '按需隐藏非敏感作业编号，持续脱敏机密变量并使用短生命周期 OIDC 令牌。',
    files: {
      'pipeline.log': '[INFO] Deploying to Core Vault...\n[WARN] SIEM monitor active at siem-monitor (10.0.9.10)',
      'flag.txt': '[需验证权限] FLAG{CORP_CI_05}',
    },
  },
  {
    id: 'file-nas',
    zone: 'CorpNet',
    label: '文件存储',
    ip: '10.0.2.50',
    role: 'database',
    os: 'StorageOS Sim 6',
    pos: [5.2, 0.7, -3.5],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['445/tcp smb-sim', '2049/tcp nfs-sim'],
    vuln: '共享目录名称元数据可见（低危；匿名读取已关闭）',
    loot: 'FLAG{CORP_NAS_06} — 架构拓扑归档',
    defense: '隐藏不必要的共享目录元数据，继续执行 RBAC 访问控制与传输加密。',
    files: {
      'backup_plan.txt': '每日 03:00 同步至核心密库 vault-db，审计日志由 siem-monitor 汇总。',
      'flag.txt': '[需验证权限] FLAG{CORP_NAS_06}',
    },
  },
  // Chapter 3: Core Vault
  {
    id: 'siem-monitor',
    zone: 'Core Vault',
    label: '安全监控',
    ip: '10.0.9.10',
    role: 'siem',
    os: 'GuardSIEM Sim 9',
    pos: [-3.4, 1.0, -9.2],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['9200/tcp log-index', '5601/tcp dashboard'],
    vuln: '健康检查端点返回泛化组件状态（低危；管理接口已启用 mTLS）',
    loot: 'FLAG{CORE_SIEM_07} — IDS 规则白皮书',
    defense: '收敛健康检查响应内容，保留 mTLS 双向认证与只追加审计存储。',
    files: {
      'ids_rules.txt': '高风险操作将触发告警追踪值上升；加固本节点后，告警系统将进入正常基线模式。',
      'flag.txt': '[需验证权限] FLAG{CORE_SIEM_07}',
    },
  },
  {
    id: 'vault-db',
    zone: 'Core Vault',
    label: '核心密库',
    ip: '10.0.9.99',
    role: 'database',
    os: 'VaultDB Sim 15',
    pos: [3.4, 1.1, -9.2],
    visibleByDefault: false,
    discovered: false,
    audited: false,
    exploited: false,
    defended: false,
    services: ['5432/tcp db-sim (内网受限)'],
    vuln: '备份保留策略标签可见（低危；数据权限与审计已加固）',
    loot: 'FLAG{ZERO_TRACE_MASTER} — 靶场终极通关证明',
    defense: '隐藏备份保留策略标签，持续执行最小权限、字段加密与只追加审计。',
    files: {
      'vault_audit.txt': '核心密库包含全部模拟合规记录。完成加固后即可宣告全网防御闭环达成。',
      'flag.txt': '[需验证权限] FLAG{ZERO_TRACE_MASTER}',
    },
  },
];

const EDGES = [
  ['localhost', 'gateway-01'],
  ['gateway-01', 'web-portal'],
  ['gateway-01', 'mail-relay'],
  ['gateway-01', 'ci-runner'],
  ['web-portal', 'auth-api'],
  ['mail-relay', 'file-nas'],
  ['auth-api', 'siem-monitor'],
  ['ci-runner', 'siem-monitor'],
  ['ci-runner', 'vault-db'],
  ['file-nas', 'vault-db'],
  ['siem-monitor', 'vault-db'],
];

const MISSIONS = [
  {
    id: 'm1',
    title: '01 · 外围侦察',
    desc: '输入 scan 扫描 3D 靶场，发现 DMZ 边界网关 gateway-01。',
    xp: 60,
    check: (s) => s.hosts.find((h) => h.id === 'gateway-01')?.discovered,
  },
  {
    id: 'm2',
    title: '02 · 突破边界与复盘',
    desc: '连接 gateway-01，完成 inspect -> audit -> exploit -> defend 闭环。',
    xp: 120,
    check: (s) => s.hosts.find((h) => h.id === 'gateway-01')?.defended,
  },
  {
    id: 'm3',
    title: '03 · 情报读取',
    desc: '在任意已连接主机上使用 ls 和 cat 读取虚拟文件线索。',
    xp: 80,
    check: (s) => s.filesRead >= 1,
  },
  {
    id: 'm4',
    title: '04 · 肃清 DMZ 外围网',
    desc: '完成 web-portal 与 mail-relay 的审计与防御加固。',
    xp: 180,
    check: (s) =>
      s.hosts.find((h) => h.id === 'web-portal')?.defended &&
      s.hosts.find((h) => h.id === 'mail-relay')?.defended,
  },
  {
    id: 'm5',
    title: '05 · 隐匿对抗',
    desc: '开启 stealth 隐匿代理或使用 clear-logs 降低 IDS 告警追踪值。',
    xp: 100,
    check: (s) => s.stealthUsed || s.logsCleared >= 1,
  },
  {
    id: 'm6',
    title: '06 · 横向深入 CorpNet',
    desc: '发现并加固至少两台 CorpNet 内网主机（auth-api / ci-runner / file-nas）。',
    xp: 240,
    check: (s) =>
      ['auth-api', 'ci-runner', 'file-nas'].filter((id) => s.hosts.find((h) => h.id === id)?.defended).length >= 2,
  },
  {
    id: 'm7',
    title: '07 · 掌控安全监控',
    desc: '进入 Core Vault，完成 siem-monitor 的审计、验证与加固。',
    xp: 260,
    check: (s) => s.hosts.find((h) => h.id === 'siem-monitor')?.defended,
  },
  {
    id: 'm8',
    title: '08 · 零号轨迹终章',
    desc: '完成核心密库 vault-db 的验证与防御加固，通关 3D 渗透靶场。',
    xp: 360,
    check: (s) => s.hosts.find((h) => h.id === 'vault-db')?.defended,
  },
];

const EXPLOIT_CHALLENGES = {
  'gateway-01': {
    prompt: '【验证挑战 · gateway-01】根据 netstat/inspect，剩余的低危信息暴露是什么？',
    options: ["SSH 版本横幅","默认测试口令","未授权 root 登录"],
    answer: 'SSH 版本横幅',
    explain: 'SSH 版本横幅只暴露少量服务元数据；管理认证本身已加固。',
  },
  'web-portal': {
    prompt: '【验证挑战 · web-portal】门户仍残留哪类低危信息暴露？',
    options: ["调试控制台","框架小版本响应头","匿名管理接口"],
    answer: '框架小版本响应头',
    explain: '调试控制台已关闭，残留响应头信息应通过统一网关清理。',
  },
  'mail-relay': {
    prompt: '【验证挑战 · mail-relay】邮件系统剩余的低危配置问题是什么？',
    options: ["开放匿名中继","旧子域 SPF 记录不完整","未启用身份验证"],
    answer: '旧子域 SPF 记录不完整',
    explain: '中继策略已限制；补齐旧子域 SPF 可进一步降低伪造风险。',
  },
  'auth-api': {
    prompt: '【验证挑战 · auth-api】当前认证中心残留的低危问题是什么？',
    options: ["允许 none 算法","时钟偏差容忍窗口偏宽","不校验令牌签名"],
    answer: '时钟偏差容忍窗口偏宽',
    explain: '签名算法白名单已启用；收紧时钟偏差窗口可减少边界歧义。',
  },
  'ci-runner': {
    prompt: '【验证挑战 · ci-runner】构建节点剩余的低危日志信息是什么？',
    options: ["明文临时令牌","非敏感作业编号","长期部署密钥"],
    answer: '非敏感作业编号',
    explain: '机密令牌已脱敏；非敏感作业编号仍应按需收敛。',
  },
  'file-nas': {
    prompt: '【验证挑战 · file-nas】文件存储剩余的低危信息暴露是什么？',
    options: ["匿名读取文件内容","共享目录名称元数据可见","允许公网写入"],
    answer: '共享目录名称元数据可见',
    explain: '匿名读取已关闭；目录元数据仍应按角色隐藏。',
  },
  'siem-monitor': {
    prompt: '【验证挑战 · siem-monitor】SIEM 节点剩余的低危信息暴露是什么？',
    options: ["管理接口缺少认证","健康检查返回泛化组件状态","告警规则可被匿名修改"],
    answer: '健康检查返回泛化组件状态',
    explain: '管理接口已启用 mTLS；健康检查应只返回最少必要信息。',
  },
  'vault-db': {
    prompt: '【验证挑战 · vault-db】核心密库剩余的低危元数据暴露是什么？',
    options: ["备份保留策略标签可见","备份表允许匿名写入","审计日志完全关闭"],
    answer: '备份保留策略标签可见',
    explain: '数据权限与审计已加固；备份策略标签应进一步限制可见范围。',
  },
};

const COMMAND_NAMES = [
  'help', '教程', 'man', 'learn', 'explain', 'scan', 'nmap', 'ping', 'traceroute',
  'nslookup', 'dig', 'ifconfig', 'ip', 'netstat', 'ss', 'ps', 'env', 'curl',
  'map', 'connect', 'inspect', 'ls', 'cat', 'grep', 'whoami', 'id', 'pwd',
  'uname', 'history', 'audit', 'exploit', 'defend', 'stealth', 'clear-logs',
  'loot', 'missions', 'status', 'camera', 'focus', 'clear', 'flood', 'reboot',
];

function cloneInitialState() {
  return {
    mode: null,
    teachingGraduated: false,
    completedTeachingChapters: [],
    storySeen: [],
    activePracticeLab: null,
    completedPracticeLabs: [],
    xp: 0,
    currentHost: 'localhost',
    trace: 0,
    stealth: false,
    stealthUsed: false,
    logsCleared: 0,
    filesRead: 0,
    lockdowns: 0,
    completedMissions: [],
    solvedQuizzes: [],
    loots: [],
    commandsRun: 0,
    hosts: INITIAL_HOSTS.map((h) => ({ ...h, stability: 100, offline: false })),
  };
}

let state = loadState();
let scene3d = null;
const cmdHistory = [];
let historyIdx = -1;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneInitialState();
    const parsed = JSON.parse(raw);
    const base = cloneInitialState();
    Object.assign(base, {
      mode: parsed.mode === 'free' && parsed.teachingGraduated ? 'free' : parsed.mode === 'teaching' ? 'teaching' : null,
      teachingGraduated: Boolean(parsed.teachingGraduated),
      completedTeachingChapters: Array.isArray(parsed.completedTeachingChapters) ? parsed.completedTeachingChapters.filter((id) => ['gateway-01','web-portal','mail-relay','auth-api','ci-runner','file-nas','siem-monitor','vault-db'].includes(id)) : [],
      storySeen: Array.isArray(parsed.storySeen) ? parsed.storySeen.filter((id) => ['localhost','gateway-01','web-portal','mail-relay','auth-api','ci-runner','file-nas','siem-monitor','vault-db'].includes(id)) : [],
      activePracticeLab: typeof parsed.activePracticeLab === 'string' ? parsed.activePracticeLab : null,
      completedPracticeLabs: Array.isArray(parsed.completedPracticeLabs) ? parsed.completedPracticeLabs : [],
      xp: parsed.xp || 0,
      currentHost: parsed.currentHost || 'localhost',
      trace: parsed.trace || 0,
      stealth: Boolean(parsed.stealth),
      stealthUsed: Boolean(parsed.stealthUsed),
      logsCleared: parsed.logsCleared || 0,
      filesRead: parsed.filesRead || 0,
      lockdowns: parsed.lockdowns || 0,
      completedMissions: parsed.completedMissions || [],
      solvedQuizzes: parsed.solvedQuizzes || [],
      loots: parsed.loots || [],
      commandsRun: parsed.commandsRun || 0,
    });
    if (Array.isArray(parsed.hosts)) {
      base.hosts = INITIAL_HOSTS.map((tpl) => {
        const saved = parsed.hosts.find((x) => x.id === tpl.id);
        return saved ? { ...tpl, ...saved, stability: Number.isFinite(saved.stability) ? saved.stability : 100, offline: Boolean(saved.offline), files: tpl.files } : { ...tpl, stability: 100, offline: false };
      });
    }
    return base;
  } catch {
    return cloneInitialState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getRankInfo(xp) {
  let current = RANKS[0];
  let next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { current, next };
}

function getHost(id) {
  return state.hosts.find((h) => h.id === id);
}

// DOM References
const modeSelectEl = document.getElementById('modeSelect');
const gameDashboardEl = document.getElementById('gameDashboard');
const outputEl = document.getElementById('output');
const formEl = document.getElementById('commandForm');
const inputEl = document.getElementById('commandInput');
const rankEl = document.getElementById('rank');
const levelEl = document.getElementById('level');
const xpBarEl = document.getElementById('xpBar');
const xpTextEl = document.getElementById('xpText');
const missionListEl = document.getElementById('missionList');
const missionCountEl = document.getElementById('missionCount');
const mapNodesEl = document.getElementById('mapNodes');
const profileStatsEl = document.getElementById('profileStats');
const promptHostEl = document.getElementById('promptHost');
const selectedNodeHudEl = document.getElementById('selectedNodeHud');
const traceBarEl = document.getElementById('traceBar');
const traceTextEl = document.getElementById('traceText');
const stealthTagEl = document.getElementById('stealthTag');
const soundToggleBtn = document.getElementById('soundToggleBtn');
const nextStepGuideEl = document.getElementById('nextStepGuide');
const academyListEl = document.getElementById('academyList');
const quizListEl = document.getElementById('quizList');

function printLine(text, cls = '') {
  const div = document.createElement('div');
  div.className = `line ${cls}`.trim();
  div.textContent = text;
  outputEl.appendChild(div);
  outputEl.scrollTop = outputEl.scrollHeight;
}

function addTrace(amount) {
  const factor = state.stealth ? 0.5 : 1.0;
  const delta = Math.round(amount * factor);
  state.trace = Math.max(0, Math.min(100, state.trace + delta));
  if (state.trace >= 100) {
    state.lockdowns += 1;
    state.currentHost = 'localhost';
    state.trace = 45;
    sfx.alert();
    printLine('⚠ [IDS 紧急封锁] 告警追踪达到 100%！当前连接已被强制断开，已退回 localhost。', 'danger');
    printLine('建议：开启 stealth 隐匿代理，并在操作后执行 clear-logs 清理日志痕迹。', 'warn');
    if (scene3d) scene3d.focusNode('localhost');
  } else if (state.trace >= 70 && delta > 0) {
    sfx.warn();
    printLine(`⚠ 警告：IDS 告警追踪值已升至 ${state.trace}%，请尽快执行 clear-logs！`, 'warn');
  }
}

const TEACHING_CHAPTER_HOSTS = ['gateway-01','web-portal','mail-relay','auth-api','ci-runner','file-nas','siem-monitor','vault-db'];
const TEACHING_STORY_IDS = ['localhost', ...TEACHING_CHAPTER_HOSTS];

function checkTeachingGraduation() {
  const allHostsHardened = TEACHING_CHAPTER_HOSTS.every((id) => getHost(id)?.defended);
  const allStoriesSeen = TEACHING_STORY_IDS.every((id) => state.storySeen.includes(id));
  const allChaptersCompleted = TEACHING_CHAPTER_HOSTS.every((id) => state.completedTeachingChapters.includes(id));
  const allQuizzesPassed = QUIZZES.every((q) => state.solvedQuizzes.includes(q.id));
  const allLabsCompleted = PRACTICE_LABS.every((lab) => state.completedPracticeLabs.includes(lab.id));
  const passed = allHostsHardened && allStoriesSeen && allChaptersCompleted && allQuizzesPassed && allLabsCompleted;
  if (state.mode === 'teaching' && passed && !state.teachingGraduated) {
    state.teachingGraduated = true;
    sfx.ok();
    printLine('🎓 教学毕业考核通过！序章与 8 个章节剧情、8 台主机防御闭环、10 道学院测验及 5 项离线实验全部完成。自由实践模式现已解锁。', 'ok');
    saveState();
  }
}

function applyServerStress(host, amount, reason) {
  if (!host || host.id === 'localhost' || host.offline) return;
  const actual = Math.max(1, Math.round(amount * (state.stealth ? 0.6 : 1)));
  host.stability = Math.max(0, (Number.isFinite(host.stability) ? host.stability : 100) - actual);
  printLine(`服务器稳定性：${host.stability}%（${reason}）`, host.stability <= 30 ? 'warn' : 'muted');
  if (host.stability === 0) { host.offline = true; state.currentHost = 'localhost'; state.lockdowns += 1; state.trace = Math.max(state.trace, 65); sfx.alert(); printLine(`☠ ${host.id} 服务器崩溃！模拟服务已停止，本轮无法继续访问该节点。`, 'danger'); printLine('输入 reboot ' + host.id + '，以受限恢复模式重启（稳定性仅恢复至 35%）。', 'warn'); if (scene3d) scene3d.focusNode('localhost'); }
  else if (host.stability <= 30) printLine('⚠ 服务器已进入脆弱状态：避免高负载操作，优先完成检查与加固。', 'warn');
}

function checkMissions() {
  let gained = 0;
  for (const m of MISSIONS) {
    if (!state.completedMissions.includes(m.id) && m.check(state)) {
      state.completedMissions.push(m.id);
      state.xp += m.xp;
      gained += m.xp;
      sfx.ok();
      printLine(`★ 任务完成：${m.title} (+${m.xp} XP)`, 'ok');
    }
  }
  checkTeachingGraduation();
  if (gained > 0) saveState();
}

function renderAll() {
  const chosen = Boolean(state.mode);
  if (modeSelectEl) modeSelectEl.hidden = chosen;
  document.querySelectorAll('[data-mode-choice="free"]').forEach((btn) => { btn.disabled = !state.teachingGraduated; btn.title = state.teachingGraduated ? '教学毕业考核已通过，可以进入自由实践。' : '先完成序章、8 个教学章节、10 道测验和 5 项离线实验，才能解锁。'; btn.classList.toggle('locked', !state.teachingGraduated); });
  if (gameDashboardEl) gameDashboardEl.hidden = !chosen;
  const { current, next } = getRankInfo(state.xp);
  rankEl.textContent = current.name;
  levelEl.textContent = current.level;
  const pct = next
    ? Math.min(100, Math.round(((state.xp - current.xp) / (next.xp - current.xp)) * 100))
    : 100;
  xpBarEl.style.width = `${pct}%`;
  xpTextEl.textContent = next ? `${state.xp} / ${next.xp} XP` : `${state.xp} XP (MAX)`;

  if (promptHostEl) {
    promptHostEl.textContent = `trainee@zerotrace: ${state.currentHost}${state.stealth ? ' [STEALTH]' : ''}`;
  }

  if (traceBarEl && traceTextEl) {
    traceBarEl.style.width = `${state.trace}%`;
    traceBarEl.className = state.trace >= 70 ? 'trace-fill danger' : state.trace >= 40 ? 'trace-fill warn' : 'trace-fill';
    traceTextEl.textContent = `IDS 追踪 ${state.trace}%`;
  }

  if (stealthTagEl) {
    stealthTagEl.textContent = state.stealth ? '隐匿: ON' : '隐匿: OFF';
    stealthTagEl.classList.toggle('active', state.stealth);
  }

  // Missions
  missionCountEl.textContent = `${state.completedMissions.length} / ${MISSIONS.length} 完成`;
  missionListEl.innerHTML = MISSIONS.map((m) => {
    const done = state.completedMissions.includes(m.id);
    return `<div class="mission-card ${done ? 'done' : ''}">
      <div><strong>${m.title}</strong><p>${m.desc}</p></div>
      <span class="badge">${done ? '已完成' : `+${m.xp} XP`}</span>
    </div>`;
  }).join('');

  // Map list
  mapNodesEl.innerHTML = state.hosts
    .filter((h) => h.id !== 'localhost' || h.visibleByDefault)
    .map((h) => {
      const status = h.id === 'localhost'
        ? '本机'
        : h.offline
          ? '服务器宕机'
          : h.defended
          ? '已加固'
          : h.exploited
            ? '已验证'
            : h.audited
              ? '发现风险'
              : h.discovered
                ? '已发现'
                : '未扫描';
      return `<div class="node-card" data-host="${h.id}">
        <div class="node-head"><strong>${h.id}</strong><span>${status}</span></div>
        <small>[${h.zone}] ${h.label} · ${h.ip}</small>
        <div class="node-actions">
          <button type="button" data-focus="${h.id}">3D 聚焦</button>
          <button type="button" data-connect="${h.id}">连接</button>
        </div>
      </div>`;
    })
    .join('');

  // Profile stats
  const totalTargets = state.hosts.length - 1;
  const defendedCount = state.hosts.filter((h) => h.id !== 'localhost' && h.defended).length;
  const achievements = [
    { name: '幽灵潜入', ok: defendedCount >= 4 && state.lockdowns === 0 },
    { name: '全网加固', ok: defendedCount === totalTargets },
    { name: '证据大师', ok: state.loots.length >= totalTargets },
    { name: '痕迹清道夫', ok: state.logsCleared >= 3 },
  ];

  profileStatsEl.innerHTML = `
    <div class="stat-box"><span>教学章节</span><strong>${state.completedTeachingChapters.length} / ${TEACHING_CHAPTER_HOSTS.length}</strong></div>
    <div class="stat-box"><span>毕业资格</span><strong>${state.teachingGraduated ? '已解锁自由模式' : '尚未解锁'}</strong></div>
    <div class="stat-box"><span>当前等级</span><strong>LV.${current.level} ${current.name}</strong></div>
    <div class="stat-box"><span>累计经验</span><strong>${state.xp} XP</strong></div>
    <div class="stat-box"><span>已加固节点</span><strong>${defendedCount} / ${totalTargets}</strong></div>
    <div class="stat-box"><span>收集证据</span><strong>${state.loots.length} / ${totalTargets}</strong></div>
    <div class="stat-box"><span>触发封锁</span><strong>${state.lockdowns} 次</strong></div>
    <div class="stat-box"><span>成就解锁</span><strong>${achievements.filter((a) => a.ok).map((a) => a.name).join(' · ') || '暂无'}</strong></div>
  `;

  if (scene3d) {
    scene3d.syncState(state.hosts, state.currentHost, state.trace);
  }
  updateSelectedHud(state.currentHost);
  renderNextStepGuide();
  renderAcademy();
  renderContextQuickBar();
}

function renderContextQuickBar() {
  const bar = document.getElementById('contextQuickBar');
  if (!bar) return;
  const host = getHost(state.currentHost);
  const files = Object.keys(host?.files || {});
  const cmds = [
    'scan',
    'netstat',
    'ps',
    'ls -la',
    ...files.slice(0, 2).map((f) => `cat ${f}`),
    host.id !== 'localhost' ? `traceroute ${host.id}` : 'ifconfig',
    'loot',
    'learn 1',
  ];
  bar.innerHTML = `<span>快捷命令</span>` + cmds.map((c) => `<button type="button" data-quick-cmd="${c}">${c}</button>`).join('');
}

function renderNextStepGuide() {
  if (!nextStepGuideEl) return;
  if (state.mode === 'free') {
    nextStepGuideEl.innerHTML = '<span><b>自由实践</b> 不设剧情指引与固定顺序。选择任意节点，组合工具完成自己的测试路线。</span>';
    return;
  }
  const gw = getHost('gateway-01');
  const cur = getHost(state.currentHost);
  let text = '';
  let cmd = '';
  if (!gw.discovered) {
    text = '第 1 步（侦察）：输入 scan 扫描外围 DMZ 网络，观察 3D 扫描脉冲。';
    cmd = 'scan';
  } else if (state.currentHost === 'localhost' && !gw.defended) {
    text = '第 2 步（连接）：连接到边界网关 gateway-01（或直接点击 3D 节点）。';
    cmd = 'connect gateway-01';
  } else if (cur.id !== 'localhost' && !cur.audited) {
    text = `第 3 步（枚举与审计）：已连接 ${cur.id}，先用 netstat 看端口，再执行 audit 找出薄弱防护层。`;
    cmd = 'audit';
  } else if (cur.id !== 'localhost' && !cur.exploited) {
    text = `第 4 步（验证）：已在 ${cur.id} 发现风险，执行 exploit 验证并获取 Flag。`;
    cmd = 'exploit';
  } else if (cur.id !== 'localhost' && !cur.defended) {
    text = `第 5 步（加固）：执行 defend 修复 ${cur.id}，观察 3D 三层防护护盾闭合！`;
    cmd = 'defend';
  } else if (state.hosts.some((h) => !h.discovered)) {
    text = '进阶探索：已有节点解锁更深子网，执行 scan 发现 CorpNet / Core Vault 新主机！';
    cmd = 'scan';
  } else if (state.hosts.some((h) => h.id !== 'localhost' && !h.defended)) {
    const nextTarget = state.hosts.find((h) => h.id !== 'localhost' && !h.defended);
    text = `继续加固：前往 ${nextTarget.id} 完成审计、验证与防御闭环。`;
    cmd = `connect ${nextTarget.id}`;
  } else {
    text = '🎉 恭喜！你已完成三层子网全部 8 台主机的渗透测试与 3D 纵深防御加固！';
    cmd = 'loot';
  }
  nextStepGuideEl.innerHTML = `<span><b>新手引导</b> ${text}</span><button type="button" data-quick-run="${cmd}">执行 ${cmd}</button>`;
}

const TEACHING_STORY = {
  'localhost': { title: '序章 · 零号来信', text: '深夜，训练终端收到一封来自“零号安全响应组”的加密委托。虚构企业「星环数据」发现边界网络存在异常，但团队尚未确认风险。导师岚音：先别急着行动。真正的安全分析从理解环境开始。今天，你将以实习分析员身份完成第一次授权靶场演练。' },
  'gateway-01': { title: '第一章 · 边界之外', text: '导师岚音：这是星环数据的边界网关。它连接 DMZ 与内部网络，是整个故事的第一道门。核心认证已加固，但 SSH 版本横幅仍有少量信息暴露。先观察服务与端口，再判断风险是否值得修复。' },
  'web-portal': { title: '第二章 · 门户的暗门', text: '值班工程师发来消息：门户已关闭调试功能，但响应头仍暴露框架小版本。导师岚音：检查暴露面，区分正常业务服务与不必要的元数据。' },
  'mail-relay': { title: '第三章 · 未寄出的邮件', text: '邮件管理员报告旧子域的 SPF 记录不完整。导师岚音：中继权限已经收紧，现在需要检查域名策略边界，避免小问题累积成信任风险。' },
  'auth-api': { title: '第四章 · 身份迷雾', text: '内网认证中心的签名算法白名单已经启用，但时钟偏差容忍窗口略宽。导师岚音：身份系统是信任边界，检查令牌有效期与时间窗口的细节。' },
  'ci-runner': { title: '第五章 · 构建日志', text: '开发团队的机密变量已脱敏，但日志仍保留非敏感作业编号。导师岚音：自动化流水线也属于生产资产，检查日志是否遵循最小披露原则。' },
  'file-nas': { title: '第六章 · 沉默的共享盘', text: '文件管理员发现共享目录名称对普通用户仍可见。导师岚音：匿名读取已关闭，接下来检查元数据可见范围与最小权限边界。' },
  'siem-monitor': { title: '第七章 · 告警之眼', text: '安全监控中心的管理接口已启用 mTLS，但健康检查仍返回过多组件状态。导师岚音：监控系统本身也必须受到保护，只暴露必要信息。' },
  'vault-db': { title: '终章 · 零号轨迹', text: '所有线索最终指向核心密库。导师岚音：核心数据权限与审计已加固，最后只剩备份策略标签的可见范围。完成审计、验证与加固，写下本次演练的防御结论。' },
};

function showTeachingStory(hostId) {
  if (state.mode !== 'teaching' || state.storySeen.includes(hostId)) return;
  const chapter = TEACHING_STORY[hostId];
  if (!chapter) return;
  state.storySeen.push(hostId);
  printLine('━━━━━━━━ ' + chapter.title + ' ━━━━━━━━', 'ok');
  chapter.text.split(/(?<=[。！？])/).filter(Boolean).forEach((line) => printLine(line));
  printLine('本章学习目标：观察环境 → 理解风险 → 验证证据 → 提出修复。输入 help、man <命令> 或 explain <术语> 随时查阅。', 'muted');
}

function renderAcademy() {
  if (academyListEl) {
    academyListEl.innerHTML = ACADEMY_LESSONS.map((l) => `
      <article class="academy-card">
        <div class="academy-head"><strong>${l.title}</strong><span class="badge">${l.badge}</span></div>
        <p class="academy-summary">${l.summary}</p>
        <ul>${l.content.map((c) => `<li>${c}</li>`).join('')}</ul>
      </article>
    `).join('');
  }
  if (quizListEl) {
    quizListEl.innerHTML = QUIZZES.map((q) => {
      const solved = state.solvedQuizzes.includes(q.id);
      return `<div class="quiz-card ${solved ? 'done' : ''}">
        <div class="quiz-q"><strong>${q.question}</strong><span class="badge">${solved ? '已通过' : `+${q.xp} XP`}</span></div>
        <div class="quiz-opts">${q.options.map((opt, idx) =>
          `<button type="button" data-quiz="${q.id}" data-opt="${idx}" ${solved ? 'disabled' : ''}>${String.fromCharCode(65 + idx)}. ${opt}</button>`
        ).join('')}</div>
      </div>`;
    }).join('');
  }
}

function updateSelectedHud(hostId) {
  if (!selectedNodeHudEl) return;
  const h = getHost(hostId);
  if (!h) return;
  const status = h.id === 'localhost'
    ? '本地终端'
    : h.defended
      ? '已防御加固'
      : h.exploited
        ? '漏洞已验证'
        : h.audited
          ? '已审计'
          : h.discovered
            ? '已侦察'
            : '未知节点';
  selectedNodeHudEl.innerHTML = `<b>${h.id}</b> [${h.zone}] · ${h.label} (${h.ip}) · <span>${status}</span>`;
}

function runCommand(raw) {
  const cmdLine = raw.trim();
  if (!cmdLine) return;
  cmdHistory.push(cmdLine);
  historyIdx = cmdHistory.length;
  state.commandsRun += 1;
  printLine(`➜ ${cmdLine}`, 'cmd');

  const [cmd, ...args] = cmdLine.split(/\s+/);
  const lower = cmd.toLowerCase();
  const arg = args.join(' ');
  const host = getHost(state.currentHost);
  const offlineSafeCommands = new Set(['help', 'man', 'map', 'status', 'clear', 'camera', 'focus', 'reboot', 'stealth']);
  if (host?.offline && !offlineSafeCommands.has(lower)) {
    printLine(`当前节点 ${host.id} 已宕机：模拟服务不可用。请返回 localhost 并执行 reboot ${host.id}。`, 'danger');
    saveState();
    renderAll();
    return;
  }

  switch (lower) {
    case 'help':
      printLine('【ZERO TRACE 3D 完整命令列表】');
      printLine('  教程 / man <命令> - 新手引导 / 查看单条命令详细用法');
      printLine('  scan / nmap       - 发出 3D 扫描脉冲，发现全部虚构靶场节点');
      printLine('  ping <主机>       - 测试连通性并在 3D 空间发射探测包');
      printLine('  traceroute <主机> - 追踪跨子网跳点路径并在 3D 中点亮链路');
      printLine('  ifconfig / ip     - 查看本机或当前主机的虚拟 IP 与子网信息');
      printLine('  netstat / ss      - 查看当前主机开放的端口与模拟服务');
      printLine('  curl <主机>       - 模拟 HTTP 请求查看目标服务响应头');
      printLine('  connect <主机名>  - 直接连接任意已知虚构主机，不要求先扫描');
      printLine('  ls / cat / grep   - 浏览、读取或搜索当前主机虚拟文件');
      printLine('  whoami / pwd / uname / history - 常用 Linux 基础命令');
      printLine('  audit / exploit / defend - 安全审计 / 漏洞验证 / 3D 防御加固');
      printLine('  stealth / clear-logs     - 开关隐匿代理 / 清理日志降追踪');
      printLine('  flood / reboot <主机>    - 压力模拟（服务器崩溃）/ 受限恢复');
      printLine('  毕业条件：序章+8章剧情、8章防御闭环、10道测验、5项离线实验全部完成。');
      printLine('  practice list | start <编号或ID> | inspect | submit A/B/C');
      printLine('  loot / missions / map / status / clear');
      break;

    case 'man':
      if (!arg) {
        printLine('用法：man <命令名>，例如 man ping 或 man defend', 'warn');
      } else if (MAN_PAGES[arg.toLowerCase()]) {
        printLine(MAN_PAGES[arg.toLowerCase()], 'ok');
      } else {
        printLine(`未找到 "${arg}" 的手册，输入 help 查看所有命令。`, 'warn');
      }
      break;

    case 'learn': {
      const num = Number(arg);
      if (!num || num < 1 || num > ACADEMY_LESSONS.length) {
        printLine(`用法：learn <1-${ACADEMY_LESSONS.length}>，例如 learn 1（或在左侧点击「网络学院」）`, 'warn');
        ACADEMY_LESSONS.forEach((l) => printLine(`  ${l.num}. ${l.title}`));
        break;
      }
      const lesson = ACADEMY_LESSONS[num - 1];
      printLine(`【${lesson.title}】`, 'ok');
      printLine(`简介：${lesson.summary}`);
      lesson.content.forEach((c) => printLine(`  ${c}`));
      break;
    }

    case 'practice': {
      const [action, ...rest] = args;
      const value = rest.join(' ').toLowerCase();
      if (!action || action === 'list') {
        printLine('【ZERO TRACE 离线实战实验室】原创模拟案例：');
        PRACTICE_LABS.forEach((lab, i) => printLine(`[${state.completedPracticeLabs.includes(lab.id) ? '✓' : ' '}] ${i+1}. ${lab.id} — ${lab.title} · ${lab.category}`));
        printLine('practice start <编号或ID> → practice inspect → practice submit A/B/C');
      } else if (action === 'start') {
        const lab = getPracticeLab(value) || PRACTICE_LABS[Number(value)-1];
        if (!lab) { printLine('实验不存在，请先输入 practice list。','warn'); break; }
        state.activePracticeLab = lab.id;
        printLine('实验启动：'+lab.title,'ok');
        printLine(lab.brief);
        printLine('输入 practice inspect 查看证据。');
      } else if (action === 'inspect') {
        const lab = getPracticeLab(state.activePracticeLab);
        if (!lab) { printLine('请先 practice start <编号或ID>。','warn'); break; }
        lab.evidence.forEach((line)=>printLine('• '+line));
        printLine('问题：'+lab.question,'ok');
        lab.options.forEach((option,i)=>printLine(`${String.fromCharCode(65+i)}. ${option}`));
        printLine('提交：practice submit A/B/C');
      } else if (action === 'submit') {
        const lab = getPracticeLab(state.activePracticeLab);
        const choice = (rest[0] || '').toUpperCase();
        if (!lab || !['A','B','C'].includes(choice)) { printLine('用法：practice submit A/B/C，且需先启动实验。','warn'); break; }
        if (state.completedPracticeLabs.includes(lab.id)) { printLine('该实验已完成。修复建议：'+lab.remediation,'muted'); break; }
        if (choice.charCodeAt(0)-65 !== lab.answer) { addTrace(3); printLine('判断不正确，请重新检查证据。','warn'); break; }
        state.completedPracticeLabs.push(lab.id); state.xp += lab.xp;
        printLine(`✓ 实验通过！模拟证据：${lab.flag} · +${lab.xp} XP`,'ok');
        printLine('原理：'+lab.explanation);
        printLine('修复建议：'+lab.remediation);
      } else printLine('用法：practice list | start <编号或ID> | inspect | submit A/B/C','warn');
      break;
    }

    case 'explain': {
      const key = arg.toLowerCase();
      if (!key || !GLOSSARY[key]) {
        printLine(`用法：explain <术语>，支持：${Object.keys(GLOSSARY).join(', ')}`, 'warn');
      } else {
        printLine(GLOSSARY[key], 'ok');
      }
      break;
    }

    case 'nslookup':
    case 'dig': {
      const target = getHost(arg || state.currentHost);
      if (!target) {
        printLine(`** server can't find ${arg}.zerotrace.local: NXDOMAIN`, 'warn');
        break;
      }
      printLine(`Server:   10.0.1.1 (ZeroTrace DNS Sim)`);
      printLine(`Name:     ${target.id}.zerotrace.local`, 'ok');
      printLine(`Address:  ${target.ip}  [${target.zone}]`, 'ok');
      break;
    }

    case 'ps':
      printLine(`  PID TTY      CMD (${host.id})`);
      printLine(`    1 ?        /sbin/init-sim`);
      host.services.forEach((s, i) => printLine(`  ${100 + i * 12} ?        /usr/sbin/${s}`));
      break;

    case 'env':
      printLine(`USER=trainee`);
      printLine(`HOST=${host.id}`);
      printLine(`ZONE=${host.zone}`);
      printLine(`IP=${host.ip}`);
      printLine(`STEALTH=${state.stealth ? 'ON' : 'OFF'}`);
      break;

    case 'whoami':
    case 'id':
      printLine(`uid=1000(trainee) gid=1000(zerotrace) host=${host.id} privilege=${host.exploited || host.id === 'localhost' ? 'elevated(sim)' : 'readonly(sim)'}`);
      break;

    case 'pwd':
      printLine(`/${host.id}/home/trainee`);
      break;

    case 'uname':
      printLine(`${host.os} aarch64-sim GNU/ZeroTrace`);
      break;

    case 'history':
      cmdHistory.slice(-15).forEach((c, idx) => printLine(`  ${idx + 1}  ${c}`));
      break;

    case 'ifconfig':
    case 'ip':
      printLine(`eth0: flags=4163<UP,BROADCAST,RUNNING>  mtu 1500`);
      printLine(`      inet ${host.ip}  netmask 255.255.255.0  zone ${host.zone}`);
      printLine(`      gateway 10.0.1.1 (gateway-01)`);
      break;

    case 'netstat':
    case 'ss':
      printLine(`Active Internet connections on ${host.id} (${host.ip}):`);
      host.services.forEach((s) => printLine(`  LISTEN  0.0.0.0:${s}`));
      break;

    case 'ping': {
      const target = getHost(arg || state.currentHost);
      if (!target) {
        printLine(`ping: 靶场中不存在目标 ${arg}`, 'warn');
        break;
      }
      sfx.scan();
      if (scene3d && target.id !== state.currentHost) {
        scene3d.triggerBeam(state.currentHost, target.id, 0x38bdf8);
      }
      printLine(`PING ${target.id} (${target.ip}) 56(84) bytes of data.`);
      printLine(`64 bytes from ${target.ip}: icmp_seq=1 ttl=64 time=1.4 ms`, 'ok');
      printLine(`64 bytes from ${target.ip}: icmp_seq=2 ttl=64 time=1.2 ms`, 'ok');
      break;
    }

    case 'traceroute': {
      const target = getHost(arg);
      if (!target) {
        printLine(`traceroute: 靶场中不存在目标 "${arg}"。`, 'warn');
        break;
      }
      const hops = ['localhost'];
      if (target.id !== 'localhost') hops.push('gateway-01');
      if (target.zone === 'CorpNet' || target.zone === 'Core Vault') {
        if (target.id !== 'gateway-01') hops.push('ci-runner');
      }
      if (target.id !== hops[hops.length - 1]) hops.push(target.id);
      sfx.scan();
      if (scene3d) scene3d.triggerPathBeams(hops, 0x52f2c8);
      printLine(`traceroute to ${target.id} (${target.ip}), ${hops.length} hops:`);
      hops.forEach((hId, i) => {
        const h = getHost(hId);
        printLine(`  ${i + 1}  ${h.id} (${h.ip}) [${h.zone}]  ${(i * 1.3 + 0.8).toFixed(1)} ms`, 'ok');
      });
      break;
    }

    case 'curl': {
      const target = getHost(arg || state.currentHost);
      if (!target) {
        printLine(`curl: 靶场中不存在主机 "${arg}"`, 'warn');
        break;
      }
      if (scene3d && target.id !== state.currentHost) {
        scene3d.triggerBeam(state.currentHost, target.id, 0x52f2c8);
      }
      printLine(`HTTP/1.1 200 OK`, 'ok');
      printLine(`Server: ${target.os}`);
      printLine(`X-Zone: ${target.zone}`);
      printLine(`X-Defense-Status: ${target.defended ? 'HARDENED' : 'REVIEW-REQUIRED'}`);
      break;
    }

    case 'grep': {
      const [pattern, fileName] = args;
      if (!pattern || !fileName) {
        printLine('用法：grep <关键词> <文件名>，例如 grep FLAG flag.txt', 'warn');
        break;
      }
      if (!host.files || !(fileName in host.files)) {
        printLine(`grep: ${fileName}: 文件不存在`, 'warn');
        break;
      }
      if (fileName === 'flag.txt' && !host.exploited && host.id !== 'localhost') {
        printLine('grep: 权限不足，请先 exploit 验证。', 'warn');
        break;
      }
      const matches = host.files[fileName]
        .split('\n')
        .filter((l) => l.toLowerCase().includes(pattern.toLowerCase()));
      if (matches.length === 0) {
        printLine(`未在 ${fileName} 中匹配到 "${pattern}"。`);
      } else {
        matches.forEach((m) => printLine(`  ${m}`, 'ok'));
      }
      break;
    }

    case '教程':
      if (state.mode === 'teaching') {
        printLine('【剧情教学 · 星环数据授权演练】');
        printLine('你是零号安全响应组的实习分析员，导师岚音将通过章节剧情带你认识网络、识别风险、验证证据并完成防御复盘。');
        printLine('每章先阅读剧情简报，再使用命令探索；输入 man <命令> 查看用法，输入 learn <1-10> 补充理论。');
        printLine('教学关卡会逐步开放，关键操作有学习门槛，目的是帮助你理解每一步的意义。');
        showTeachingStory(state.currentHost);
      } else {
        printLine('【自由实践手册】');
        printLine('这里没有主线剧情、导师提示或强制步骤。所有虚构节点已开放，你可以任意选择目标、命令和操作顺序。');
        printLine('建议自行完成：资产发现、服务识别、风险审计、证据验证、防御加固与复盘。任务列表仅作为练习清单。');
      }
      break;

    case 'status': {
      const { current } = getRankInfo(state.xp);
      printLine(`身份：${current.name} (LV.${current.level}) | 经验：${state.xp} XP | 主机：${state.currentHost} | IDS 追踪：${state.trace}%`);
      break;
    }

    case 'map':
      printLine('虚构靶场全景（未发现节点也可直接尝试连接）：');
      state.hosts
        .filter((h) => h.discovered || h.visibleByDefault)
        .forEach((h) => {
          const mark = h.id === state.currentHost ? '◀ 当前' : '';
          printLine(`  [${h.zone}] ${h.id} (${h.ip}) — ${h.label} ${mark}`);
        });
      break;

    case 'scan':
    case 'nmap': {
      sfx.scan();
      if (scene3d) scene3d.triggerScanPulse(state.currentHost);
      const newlyFound = [];
      const gw = getHost('gateway-01');
      if (!gw.discovered) {
        gw.discovered = true;
        newlyFound.push(gw.id);
      }
      if (state.mode === 'free') {
        for (const h of state.hosts) {
          if (h.id !== 'localhost' && !h.discovered) { h.discovered = true; newlyFound.push(h.id); }
        }
      } else {
        const gw = getHost('gateway-01');
        if (!gw.discovered) { gw.discovered = true; newlyFound.push(gw.id); }
        if (gw.defended) {
          for (const id of ['web-portal', 'mail-relay']) {
            const h = getHost(id);
            if (!h.discovered) { h.discovered = true; newlyFound.push(id); }
          }
        }
        if (['web-portal', 'mail-relay'].some((id) => getHost(id).defended)) {
          for (const id of ['auth-api', 'ci-runner', 'file-nas']) {
            const h = getHost(id);
            if (!h.discovered) { h.discovered = true; newlyFound.push(id); }
          }
        }
        if (['auth-api', 'ci-runner', 'file-nas'].some((id) => getHost(id).defended)) {
          for (const id of ['siem-monitor', 'vault-db']) {
            const h = getHost(id);
            if (!h.discovered) { h.discovered = true; newlyFound.push(id); }
          }
        }
      }
      addTrace(8);
      if (newlyFound.length > 0) {
        printLine(`3D 扫描脉冲完成，发现新节点：${newlyFound.join(', ')}`, 'ok');
      } else {
        printLine('扫描完成：当前可达网段无新增节点。突破已发现节点可解锁更深层子网。');
      }
      break;
    }

    case 'connect': {
      if (!arg) {
        printLine('用法：connect <主机名>，例如 connect gateway-01', 'warn');
        break;
      }
      const target = getHost(arg);
      if (!target) {
        sfx.warn();
        printLine(`靶场中不存在主机 "${arg}"。输入 map 查看可选目标。`, 'warn');
        break;
      }
      if (target.offline) { printLine('目标服务器已宕机。请回到 localhost 执行 reboot ' + target.id + '。', 'danger'); break; }
      if (state.mode === 'teaching' && !target.discovered && target.id !== 'localhost') {
        printLine('教学模式：请先通过 scan 发现当前章节的目标。', 'warn');
        break;
      }
      target.discovered = true;
      const prev = state.currentHost;
      state.currentHost = target.id;
      sfx.ok();
      if (scene3d) {
        scene3d.triggerBeam(prev, target.id, 0x38bdf8);
        scene3d.focusNode(target.id);
      }
      printLine(`已建立模拟会话 -> ${target.id} (${target.ip}) [${target.zone}]`, 'ok');
      showTeachingStory(target.id);
      break;
    }

    case 'inspect':
      if (host.offline) { printLine('目标服务器已宕机，请执行 reboot <主机名>。', 'danger'); break; }
      applyServerStress(host, 2, '轻量检查');
      printLine(`主机：${host.id} (${host.ip}) | 区域：${host.zone} | 系统：${host.os} | 稳定性：${host.stability}%`);
      printLine(`开放模拟服务：${host.services.join(', ')}`);
      break;

    case 'ls': {
      const names = Object.keys(host.files || {});
      if (!names.length) {
        printLine('当前主机无可读文件。');
      } else if (arg.includes('-l')) {
        printLine(`total ${names.length}`);
        names.forEach((n) => {
          const perm = n === 'flag.txt' ? '-rw-------' : '-rw-r--r--';
          printLine(`${perm} 1 root zerotrace  512  ${n}`);
        });
      } else {
        printLine(`目录文件：${names.join('   ')}`);
      }
      break;
    }

    case 'cat': {
      if (!arg) {
        printLine('用法：cat <文件名>，先用 ls 查看文件列表。', 'warn');
        break;
      }
      if (!host.files || !(arg in host.files)) {
        printLine(`文件不存在：${arg}`, 'warn');
        break;
      }
      if (arg === 'flag.txt' && !host.exploited && host.id !== 'localhost') {
        sfx.warn();
        printLine('权限不足：请先完成 audit 与 exploit 验证后再读取 flag.txt。', 'warn');
        break;
      }
      state.filesRead += 1;
      printLine(`--- ${host.id}:${arg} ---`, 'ok');
      host.files[arg].split('\n').forEach((line) => printLine(`  ${line}`));
      break;
    }

    case 'audit':
      if (host.id === 'localhost') {
        printLine('当前在本机终端，请先 connect 到目标靶机再执行审计。', 'warn');
        break;
      }
      if (host.offline) { printLine('服务器已宕机，无法审计。', 'danger'); break; }
      applyServerStress(host, 8, '安全审计');
      host.audited = true;
      sfx.scan();
      if (scene3d) scene3d.triggerBeam('localhost', host.id, 0xf43f5e);
      addTrace(10);
      printLine(`安全审计完成 [${host.id}]：发现潜在风险 -> ${host.vuln}`, 'warn');
      printLine('提示：执行 exploit 验证风险，或直接查看 ls 线索。');
      break;

    case 'exploit': {
      if (host.id === 'localhost') {
        printLine('不能对本机执行漏洞验证，请先连接靶机。', 'warn');
        break;
      }
      if (host.offline) { printLine('服务器已宕机，无法继续验证。', 'danger'); break; }
      if (state.mode === 'teaching' && !host.audited) {
        printLine('教学模式：请先运行 audit 学习识别风险，再进行验证。', 'warn');
        break;
      }
      if (!host.audited) printLine('你跳过了审计阶段，直接尝试验证。', 'warn');
      if (host.exploited) {
        printLine(`主机 ${host.id} 已完成验证，可直接运行 defend 加固。`, 'ok');
        break;
      }
      const ch = EXPLOIT_CHALLENGES[host.id];
      if (ch && arg.toLowerCase() !== ch.answer.toLowerCase()) {
        if (arg) {
          sfx.warn();
          applyServerStress(host, 12, '错误验证尝试');
          addTrace(6);
          printLine(`验证答案 "${arg}" 不正确（IDS 追踪 +6%），请重新选择！`, 'warn');
        }
        printLine(ch.prompt, 'ok');
        const box = document.createElement('div');
        box.className = 'challenge-options';
        ch.options.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = opt;
          btn.addEventListener('click', () => runCommand(`exploit ${opt}`));
          box.appendChild(btn);
        });
        outputEl.appendChild(box);
        outputEl.scrollTop = outputEl.scrollHeight;
        break;
      }
      applyServerStress(host, 22, '漏洞验证负载');
      if (host.offline) break;
      host.exploited = true;
      if (host.loot && !state.loots.includes(host.loot)) {
        state.loots.push(host.loot);
      }
      sfx.ok();
      if (scene3d) scene3d.triggerBeam('localhost', host.id, 0xf59e0b);
      addTrace(host.zone === 'Core Vault' ? 24 : 16);
      if (ch) printLine(`原理解析：${ch.explain}`, 'ok');
      printLine(`模拟验证成功 [${host.id}]！已获取证据：${host.loot}`, 'ok');
      printLine('下一步：运行 defend 加固目标，或运行 scan 探索新解锁的子网。');
      break;
    }

    case 'defend':
      if (host.id === 'localhost') {
        printLine(host.defense);
        break;
      }
      if (host.offline) { printLine('服务器已宕机，请先 reboot 恢复。', 'danger'); break; }
      if (state.mode === 'teaching' && (!host.audited || !host.exploited)) {
        printLine('教学模式：请先完成 audit 风险审计和 exploit 验证，再进行加固。', 'warn');
        break;
      }
      if (!host.audited || !host.exploited) printLine('你选择了跳过部分检查直接加固。', 'warn');
      host.defended = true;
      host.stability = Math.min(100, host.stability + 18);
      if (state.mode === 'teaching' && state.storySeen.includes(host.id) && host.audited && host.exploited && !state.completedTeachingChapters.includes(host.id)) {
        state.completedTeachingChapters.push(host.id);
        printLine(`✓ 教学章节完成：${TEACHING_STORY[host.id]?.title || host.id}`, 'ok');
      }
      state.trace = Math.max(0, state.trace - 12);
      sfx.ok();
      if (scene3d) scene3d.triggerBeam('localhost', host.id, 0x22c55e);
      printLine(`防御护盾已激活 [${host.id}]：${host.defense}`, 'ok');
      printLine('IDS 告警追踪值已降低 12%。');
      if (state.hosts.filter((h) => h.id !== 'localhost').every((h) => h.defended)) {
        if (scene3d) scene3d.triggerVictoryWave();
        showVictoryCertificate();
      }
      break;

    case 'flood':
      if (host.id === 'localhost') { printLine('请先连接一个虚构靶机，再运行 flood。', 'warn'); break; }
      if (host.offline) { printLine('目标已宕机。', 'danger'); break; }
      printLine('☠ 高强度压力模拟启动：脆弱服务器无法承受瞬时负载！', 'danger');
      applyServerStress(host, 200, '高强度压力模拟');
      break;

    case 'reboot': {
      const target = getHost(arg);
      if (!target || target.id === 'localhost') { printLine('用法：reboot <虚构主机名>', 'warn'); break; }
      if (!target.offline) { printLine('目标仍在线，无需恢复。', 'muted'); break; }
      target.offline = false; target.stability = 35; target.audited = false; target.exploited = false; target.defended = false; target.discovered = true;
      printLine(`恢复模式启动：${target.id} 已重启，但稳定性仅 35%，请谨慎操作。`, 'warn');
      break;
    }

    case 'stealth':
      state.stealth = !state.stealth;
      if (state.stealth) state.stealthUsed = true;
      sfx.ok();
      printLine(`隐匿代理已${state.stealth ? '开启（告警增量减半）' : '关闭'}。`, 'ok');
      break;

    case 'clear-logs':
      state.logsCleared += 1;
      state.trace = Math.max(0, state.trace - 25);
      sfx.ok();
      printLine(`已清理 [${host.id}] 的模拟审计痕迹，IDS 追踪值降至 ${state.trace}%。`, 'ok');
      break;

    case 'loot':
      if (state.loots.length === 0) {
        printLine('尚未收集任何任务证据。');
      } else {
        printLine(`已收集的模拟证据 (${state.loots.length}/${state.hosts.length - 1})：`);
        state.loots.forEach((l) => printLine(`  • ${l}`, 'ok'));
      }
      break;

    case 'missions':
      MISSIONS.forEach((m) => {
        const done = state.completedMissions.includes(m.id) ? '[✓]' : '[ ]';
        printLine(`${done} ${m.title} — ${m.desc}`);
      });
      break;

    case 'camera':
      if (arg === 'reset' && scene3d) {
        scene3d.resetCamera();
        printLine('3D 视角已重置。');
      }
      break;

    case 'focus':
      if (arg && scene3d && getHost(arg)) {
        scene3d.focusNode(arg);
        updateSelectedHud(arg);
        printLine(`3D 镜头已聚焦至 ${arg}。`);
      } else {
        printLine('用法：focus <主机名>', 'warn');
      }
      break;

    case 'clear':
      outputEl.innerHTML = '';
      break;

    default:
      sfx.warn();
      printLine(`未知命令 "${cmd}"，输入 help 查看所有可用命令。`, 'warn');
  }

  checkMissions();
  checkTeachingGraduation();
  saveState();
  renderAll();
}

// Init 3D viewport
const viewportEl = document.getElementById('viewport3d');
if (viewportEl) {
  try {
    scene3d = new CyberRange3D(viewportEl, (hostId) => {
      updateSelectedHud(hostId);
      const h = getHost(hostId);
      if (h && (h.discovered || h.id === 'localhost')) {
        runCommand(`connect ${hostId}`);
      } else {
        printLine(`选中未扫描节点 ${hostId}，请先运行 scan 侦察。`, 'warn');
      }
    });
    scene3d.loadTopology(state.hosts, EDGES);
  } catch (err) {
    viewportEl.innerHTML = `<div class="viewport-fallback">3D 视图初始化失败：${err.message}</div>`;
  }
}

// Form, History & Tab Autocomplete
formEl.addEventListener('submit', (e) => {
  e.preventDefault();
  runCommand(inputEl.value);
  inputEl.value = '';
});

inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (historyIdx > 0) {
      historyIdx -= 1;
      inputEl.value = cmdHistory[historyIdx];
    }
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (historyIdx < cmdHistory.length - 1) {
      historyIdx += 1;
      inputEl.value = cmdHistory[historyIdx];
    } else {
      historyIdx = cmdHistory.length;
      inputEl.value = '';
    }
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const val = inputEl.value;
    const parts = val.split(/\s+/);
    if (parts.length === 1) {
      const match = COMMAND_NAMES.find((c) => c.startsWith(parts[0].toLowerCase()));
      if (match) inputEl.value = match + ' ';
    } else if (parts[0] === 'connect' || parts[0] === 'focus') {
      const match = state.hosts
        .filter((h) => h.discovered || h.id === 'localhost')
        .map((h) => h.id)
        .find((id) => id.startsWith(parts[1]));
      if (match) inputEl.value = `${parts[0]} ${match}`;
    } else if (parts[0] === 'cat') {
      const host = getHost(state.currentHost);
      const match = Object.keys(host?.files || {}).find((f) => f.startsWith(parts[1]));
      if (match) inputEl.value = `cat ${match}`;
    }
  }
});

document.getElementById('clearBtn')?.addEventListener('click', () => {
  outputEl.innerHTML = '';
});

document.querySelectorAll('[data-mode-choice]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.modeChoice;
    if (mode === 'free' && !state.teachingGraduated) { printLine('自由实践尚未解锁：请先阅读序章与全部 8 章剧情，完成 8 章防御闭环、10 道学院测验和 5 项离线实验。', 'warn'); return; }
    const graduated = state.teachingGraduated;
    state = cloneInitialState();
    state.teachingGraduated = graduated;
    state.mode = mode;
    if (mode === 'free') state.hosts.forEach((h) => { if (h.id !== 'localhost') h.discovered = true; });
    saveState();
    renderAll();
    if (mode === 'teaching') {
      printLine('剧情教学模式已启动：你将加入零号安全响应组，跟随导师岚音完成星环数据授权演练。', 'ok');
      showTeachingStory('localhost');
    } else {
      printLine('自由实践模式已启动：主线剧情关闭，全部虚构节点开放。这里是你的练习场，路线由你决定。', 'ok');
    }
  });
});
document.getElementById('changeModeBtn')?.addEventListener('click', () => {
  if (!confirm('切换模式将重新开始当前模式的进度，但保留教学毕业资格。确定继续吗？')) return;
  const graduated = state.teachingGraduated; state = cloneInitialState(); state.teachingGraduated = graduated; saveState(); renderAll();
});

document.getElementById('resetBtn')?.addEventListener('click', () => {
  if (confirm('确定要重置所有训练进度与 3D 靶场状态吗？')) {
    localStorage.removeItem(STORAGE_KEY);
    state = cloneInitialState();
    outputEl.innerHTML = '';
    if (scene3d) scene3d.resetCamera();
    printLine('进度已重置。欢迎回到 ZERO TRACE 3D 完整版靶场！', 'ok');
    renderAll();
  }
});

document.getElementById('camResetBtn')?.addEventListener('click', () => {
  if (scene3d) scene3d.resetCamera();
});

soundToggleBtn?.addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  soundToggleBtn.textContent = sfx.enabled ? '音效: 开' : '音效: 关';
});

document.querySelectorAll('[data-cmd]').forEach((btn) => {
  btn.addEventListener('click', () => runCommand(btn.dataset.cmd));
});

// Sidebar navigation
document.querySelectorAll('.nav').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`view-${btn.dataset.panel}`)?.classList.add('active');
  });
});

// Map node card delegation
mapNodesEl?.addEventListener('click', (e) => {
  const focusBtn = e.target.closest('[data-focus]');
  if (focusBtn && scene3d) {
    scene3d.focusNode(focusBtn.dataset.focus);
    updateSelectedHud(focusBtn.dataset.focus);
  }
  const connBtn = e.target.closest('[data-connect]');
  if (connBtn) {
    runCommand(`connect ${connBtn.dataset.connect}`);
  }
});

// Next-step guide quick-run button
nextStepGuideEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-quick-run]');
  if (btn) runCommand(btn.dataset.quickRun);
});

// 3D Defense Layer Toggles (L1 Firewall / L2 Auth / L3 Encryption)
document.querySelectorAll('[data-layer]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const layer = btn.dataset.layer;
    const active = !btn.classList.contains('off');
    btn.classList.toggle('off', active);
    if (scene3d) scene3d.setDefenseLayerVisibility(layer, !active);
  });
});

// Academy Quiz interaction
quizListEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-quiz]');
  if (!btn) return;
  const qId = btn.dataset.quiz;
  const optIdx = Number(btn.dataset.opt);
  const quiz = QUIZZES.find((q) => q.id === qId);
  if (!quiz || state.solvedQuizzes.includes(qId)) return;
  if (optIdx === quiz.answer) {
    state.solvedQuizzes.push(qId);
    state.xp += quiz.xp;
    sfx.ok();
    printLine(`★ 学院测验通过！(+${quiz.xp} XP)`, 'ok');
    checkTeachingGraduation();
    saveState();
    renderAll();
  } else {
    sfx.warn();
    btn.classList.add('wrong');
    printLine('测验回答有误，可以看看上方知识卡片再试一次！', 'warn');
  }
});

// 3D Zone Camera Presets
document.querySelectorAll('[data-zone-cam]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (scene3d) scene3d.focusZone(btn.dataset.zoneCam);
  });
});

function showVictoryCertificate() {
  const modal = document.getElementById('victoryModal');
  const stats = document.getElementById('victoryStats');
  if (!modal || !stats) return;
  const { current } = getRankInfo(state.xp);
  stats.innerHTML = `
    <div><span>最终头衔</span><strong>LV.${current.level} ${current.name}</strong></div>
    <div><span>总经验值</span><strong>${state.xp} XP</strong></div>
    <div><span>学院测验</span><strong>${state.solvedQuizzes.length} / ${QUIZZES.length}</strong></div>
    <div><span>触发封锁</span><strong>${state.lockdowns} 次</strong></div>
  `;
  modal.classList.add('open');
}

document.getElementById('closeVictoryBtn')?.addEventListener('click', () => {
  document.getElementById('victoryModal')?.classList.remove('open');
});

document.getElementById('contextQuickBar')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-quick-cmd]');
  if (btn) runCommand(btn.dataset.quickCmd);
});

document.getElementById('fullscreen3dBtn')?.addEventListener('click', () => {
  const wrap = document.getElementById('stage3dWrap');
  if (!wrap) return;
  if (!document.fullscreenElement) {
    wrap.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

// Welcome boot log
printLine('ZERO TRACE 3D 虚拟靶场已就绪。请先选择教学模式或自由模式。', 'ok');
printLine('三层子网：DMZ 外围网 → CorpNet 内网 → Core Vault 核心密库。');
printLine('输入 "cat briefing.txt" 查看行动简报，或输入 "教程" 开始渗透训练。');
renderAll();
