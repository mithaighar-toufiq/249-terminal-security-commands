"use strict";
/* Project 249 - Terminal Security Commands (SIMULATION ONLY).
   Nothing here executes on a real system. All output is fixed pretend data. */

var STORE_KEY = "tousi249-progress-v1";

var FILES = {
  "/home/learner": [
    { name: "notes.txt", type: "file", perm: "-rw-r--r--", size: "412", body: "Reminder: change the lab password, enable 2FA, back up weekly." },
    { name: "secret.key", type: "file", perm: "-rw-------", size: "128", body: "(pretend private key - in real life never print or share this)" },
    { name: "public.txt", type: "file", perm: "-rw-r--r--", size: "96", body: "Welcome to the TOUSI security lab. Everything here is simulated." },
    { name: "backup.sh", type: "file", perm: "-rwxr-xr-x", size: "640", body: "#!/bin/bash\n# pretend backup script (never runs here)" },
    { name: "documents", type: "dir", perm: "drwxr-xr-x", size: "4096", body: "" },
    { name: "logs", type: "dir", perm: "drwxr-x---", size: "4096", body: "" }
  ],
  "/home/learner/documents": [
    { name: "policy.pdf", type: "file", perm: "-rw-r--r--", size: "20480", body: "(pretend PDF - a real cat on a binary file shows garbage)" },
    { name: "checklist.txt", type: "file", perm: "-rw-r--r--", size: "300", body: "Patch monthly. Least privilege. Test restores. Review logs." }
  ],
  "/home/learner/logs": [
    { name: "auth.log", type: "file", perm: "-rw-r-----", size: "8192", body: "10:01 login ok user=learner\n10:04 login FAILED user=admin\n10:05 login FAILED user=admin\n10:06 login FAILED user=root\n10:09 login ok user=learner" },
    { name: "app.log", type: "file", perm: "-rw-r-----", size: "4096", body: "10:00 app started\n10:02 request /index 200\n10:03 request /login 401" }
  ]
};

var COMMANDS = {
  help: "List every simulated command",
  ls: "List files (try: ls, ls -la, ls logs)",
  pwd: "Print current directory",
  cd: "Change directory (cd documents, cd .., cd ~)",
  cat: "Show a file (cat notes.txt)",
  chmod: "Explain/change pretend permissions (chmod 600 secret.key)",
  whoami: "Show current user",
  id: "Show user and group ids",
  ps: "List pretend running processes",
  netstat: "Show pretend open network ports (alias: ss)",
  ss: "Show pretend open network ports",
  ping: "Pretend ping a host (ping example.com)",
  ssh: "Explain a pretend SSH login (ssh learner@lab.local)",
  grep: "Search pretend files (grep FAILED logs/auth.log)",
  find: "Find pretend files by name (find . -name '*.log')",
  history: "Show commands you typed this session",
  echo: "Print text back",
  sudo: "Explains why sudo must be used carefully (never runs)",
  rm: "Explains deletion risk (never deletes anything here)",
  clear: "Clear the terminal screen"
};

var LESSONS = [
  { id: "l1", title: "See where you are and what is here", cmd: "ls", detail: "Run ls -la to see hidden detail and permissions. The first column shows who can read, write and execute each file." },
  { id: "l2", title: "Check who you are logged in as", cmd: "whoami", detail: "whoami and id confirm your identity before you change anything. Never work as root for daily tasks." },
  { id: "l3", title: "Lock down a private key", cmd: "chmod", detail: "Run chmod 600 secret.key so only the owner can read it. Private keys with loose permissions are a classic breach cause." },
  { id: "l4", title: "See which ports are listening", cmd: "netstat", detail: "netstat (or ss) lists open ports. Every listening port is a door - close the ones you do not need." },
  { id: "l5", title: "Hunt failed logins in a log", cmd: "grep", detail: "Run grep FAILED logs/auth.log to spot repeated login failures, a sign of password guessing." },
  { id: "l6", title: "Understand remote login risk", cmd: "ssh", detail: "Run ssh learner@lab.local to see the safe-login checklist: keys over passwords, verify the host fingerprint." }
];

var QUIZ = [
  { q: "What does chmod 600 on a private key mean?", options: ["Everyone can read it", "Only the owner can read and write it", "It deletes the file"], answer: 1, why: "600 = owner read+write, group and others get nothing." },
  { q: "You see many FAILED logins for admin and root in auth.log. Best first step?", options: ["Ignore it, logs are noisy", "Investigate the source and check the accounts are locked down with strong passwords and 2FA", "Delete the log"], answer: 1, why: "Repeated failures can mean password guessing. Investigate, never hide evidence." },
  { q: "Why check netstat/ss output on your own server?", options: ["To find listening ports you did not expect and close them", "To make the internet faster", "It is only for decoration"], answer: 0, why: "Unexpected listening ports can mean unwanted or malicious services." },
  { q: "Safest way to log in over SSH?", options: ["Password shared with the team", "Key-based login, verify the host fingerprint, disable password login", "Turn SSH off and use telnet"], answer: 1, why: "Keys plus fingerprint checks stop most credential and man-in-the-middle attacks." },
  { q: "When is it OK to run security commands against a system?", options: ["Any time, if you are curious", "Only on systems you own or have permission to test", "Only at night"], answer: 1, why: "Testing without permission can be illegal. Own it or get written permission." }
];

var state = { cwd: "/home/learner", history: [], histIdx: -1, doneLessons: {}, quizDone: {}, quizIdx: 0 };
try {
  var saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
  if (saved && typeof saved === "object") {
    state.doneLessons = saved.doneLessons || {};
    state.quizDone = saved.quizDone || {};
  }
} catch (e) { /* file:// storage may be unavailable - run without persistence */ }

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ doneLessons: state.doneLessons, quizDone: state.quizDone })); } catch (e) {}
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function $(id) { return document.getElementById(id); }
function shortCwd() { return state.cwd === "/home/learner" ? "~" : "~" + state.cwd.slice("/home/learner".length); }

function print(text, cls) {
  var out = $("output");
  var div = document.createElement("div");
  if (cls) div.className = cls;
  div.innerHTML = esc(text);
  out.appendChild(div);
  out.scrollTop = out.scrollHeight;
}
function updatePrompt() {
  $("promptText").textContent = "learner@tousi-lab:" + shortCwd() + "$";
  $("cwdLabel").textContent = state.cwd;
}

function listDir(path) { return FILES[path] || null; }
function resolvePath(arg) {
  if (!arg || arg === "~") return "/home/learner";
  if (arg === "..") {
    var parts = state.cwd.split("/").filter(Boolean);
    if (parts.length > 2) parts.pop();
    return "/" + parts.join("/");
  }
  if (arg.charAt(0) === "/") return arg.replace(/\/$/, "") || "/";
  if (arg === ".") return state.cwd;
  return state.cwd + "/" + arg.replace(/\/$/, "");
}
function findFile(pathArg) {
  var slash = pathArg.lastIndexOf("/");
  var dir = slash >= 0 ? resolvePath(pathArg.slice(0, slash)) : state.cwd;
  var name = slash >= 0 ? pathArg.slice(slash + 1) : pathArg;
  var entries = listDir(dir);
  if (!entries) return null;
  for (var i = 0; i < entries.length; i++) if (entries[i].name === name) return entries[i];
  return null;
}

/* Pure command engine: returns {text, cls} lines. Testable without the DOM. */
function runCommand(raw) {
  var input = String(raw || "").trim();
  if (!input) return [];
  var parts = input.split(/\s+/);
  var cmd = parts[0].toLowerCase();
  var args = parts.slice(1);
  var lines = [];
  function add(text, cls) { lines.push({ text: text, cls: cls || "" }); }

  switch (cmd) {
    case "help":
      add("Simulated commands (nothing runs on a real system):");
      Object.keys(COMMANDS).forEach(function (k) { add("  " + k + " - " + COMMANDS[k]); });
      break;
    case "pwd": add(state.cwd); break;
    case "whoami": add("learner"); add("Lesson: confirm your identity before making changes. Avoid working as root.", "note"); break;
    case "id": add("uid=1000(learner) gid=1000(learner) groups=1000(learner),27(sudo)"); break;
    case "ls": {
      var flags = args.filter(function (a) { return a.charAt(0) === "-"; }).join("");
      var target = args.filter(function (a) { return a.charAt(0) !== "-"; })[0];
      var path = target ? resolvePath(target) : state.cwd;
      var entries = listDir(path);
      if (!entries) { add("ls: cannot access '" + target + "': No such directory (simulated)", "err"); break; }
      if (flags.indexOf("l") >= 0) {
        add("total " + entries.length + " (simulated)");
        entries.forEach(function (f) { add(f.perm + " 1 learner learner " + f.size + " " + f.name + (f.type === "dir" ? "/" : "")); });
        add("Lesson: -rw------- means only the owner can read/write. That is how a private key should look.", "note");
      } else {
        add(entries.map(function (f) { return f.name + (f.type === "dir" ? "/" : ""); }).join("  "));
      }
      break;
    }
    case "cd": {
      var dest = resolvePath(args[0] || "~");
      if (listDir(dest)) { state.cwd = dest; add("Moved to " + dest + " (simulated)"); }
      else add("cd: no such directory: " + (args[0] || "") + " (simulated)", "err");
      break;
    }
    case "cat": {
      if (!args[0]) { add("Usage: cat <file>  e.g. cat notes.txt", "err"); break; }
      var f = findFile(args[0]);
      if (!f) add("cat: " + args[0] + ": No such file (simulated)", "err");
      else if (f.type === "dir") add("cat: " + args[0] + ": Is a directory (simulated)", "err");
      else add(f.body);
      break;
    }
    case "chmod": {
      if (args.length < 2) { add("Usage: chmod <mode> <file>  e.g. chmod 600 secret.key", "err"); break; }
      var mode = args[0], file = findFile(args[1]);
      if (!/^[0-7]{3}$/.test(mode)) { add("chmod: invalid mode '" + mode + "' - use three digits 0-7, e.g. 600", "err"); break; }
      if (!file) { add("chmod: cannot access '" + args[1] + "': No such file (simulated)", "err"); break; }
      var names = ["---", "--x", "-w-", "-wx", "r--", "r-x", "rw-", "rwx"];
      var perm = (file.type === "dir" ? "d" : "-") + mode.split("").map(function (d) { return names[Number(d)]; }).join("");
      file.perm = perm;
      add("chmod " + mode + " " + args[1] + " -> " + perm + " (simulated, no real file changed)");
      if (mode === "600") add("Good: only the owner can read/write. Correct setting for a private key.", "note");
      else if (mode.charAt(2) !== "0") add("Warning: others have access. For secrets, prefer 600.", "err");
      break;
    }
    case "ps":
      add("  PID TTY          TIME CMD (simulated)");
      add("  101 ?        00:00:02 systemd");
      add("  240 ?        00:00:01 sshd");
      add("  512 pts/0    00:00:00 bash");
      add("Lesson: an unknown process you cannot explain deserves investigation.", "note");
      break;
    case "netstat": case "ss":
      add("Proto Local Address      State    Program (simulated)");
      add("tcp   0.0.0.0:22         LISTEN   sshd");
      add("tcp   127.0.0.1:5432     LISTEN   postgres");
      add("tcp   0.0.0.0:8080       LISTEN   lab-app");
      add("Lesson: port 22 (SSH) is open to everyone here. Restrict it by firewall or key-only login.", "note");
      break;
    case "ping": {
      var host = args.filter(function (a) { return a.charAt(0) !== "-"; })[0] || "example.com";
      if (!/^[a-zA-Z0-9.-]+$/.test(host)) { add("ping: invalid host name", "err"); break; }
      add("PING " + host + " (simulated - no packets were sent)");
      add("64 bytes from " + host + ": icmp_seq=1 time=12.4 ms (pretend)");
      add("64 bytes from " + host + ": icmp_seq=2 time=11.9 ms (pretend)");
      break;
    }
    case "ssh": {
      var target2 = args[0] || "learner@lab.local";
      add("Connecting to " + target2 + " ... (simulated - no connection made)");
      add("The authenticity of host cannot be established. Fingerprint SHA256:pretend1234 (simulated)", "note");
      add("Safe SSH checklist: verify the fingerprint out-of-band, use key-based login, disable password login, keep the server patched.");
      break;
    }
    case "grep": {
      if (args.length < 2) { add("Usage: grep <pattern> <file>  e.g. grep FAILED logs/auth.log", "err"); break; }
      var gf = findFile(args[1]);
      if (!gf || gf.type === "dir") { add("grep: " + args[1] + ": No such file (simulated)", "err"); break; }
      var hits = gf.body.split("\n").filter(function (l) { return l.indexOf(args[0]) >= 0; });
      if (hits.length) hits.forEach(function (l) { add(l); });
      else add("(no lines match '" + args[0] + "')");
      if (args[0] === "FAILED") add("Lesson: repeated FAILED logins for admin/root suggest password guessing. Check source IPs and enforce 2FA.", "note");
      break;
    }
    case "find": {
      var nameIdx = args.indexOf("-name");
      var pattern = nameIdx >= 0 ? (args[nameIdx + 1] || "").replace(/['"]/g, "") : "";
      var suffix = pattern.replace("*", "");
      var found = [];
      Object.keys(FILES).forEach(function (dir) {
        FILES[dir].forEach(function (f) { if (!suffix || f.name.slice(-suffix.length) === suffix) found.push(dir + "/" + f.name); });
      });
      if (found.length) found.forEach(function (p) { add(p); }); else add("(nothing found - simulated)");
      break;
    }
    case "history":
      if (!state.history.length) add("(no commands yet)");
      state.history.forEach(function (h, i) { add("  " + (i + 1) + "  " + h); });
      break;
    case "echo": add(args.join(" ")); break;
    case "sudo":
      add("sudo gives administrator power. It did NOT run here.", "err");
      add("Rules: use it only when needed, never run untrusted scripts with sudo, and keep sudo access limited to trusted users.", "note");
      break;
    case "rm":
      add("rm deletes files permanently - there is no recycle bin. Nothing was deleted here.", "err");
      add("Safer habit: ls the target first, avoid rm -rf on paths you have not double-checked, keep backups.", "note");
      break;
    case "clear": lines.push({ text: "", cls: "__clear__" }); break;
    default:
      add("bash: " + cmd + ": command not found (simulated). Type help for the list.", "err");
  }
  return lines;
}

function completeLessonsFor(cmd) {
  var changed = false;
  LESSONS.forEach(function (l) {
    if (l.cmd === cmd && !state.doneLessons[l.id]) { state.doneLessons[l.id] = true; changed = true; }
  });
  if (changed) { save(); renderProgress(); }
}

function execute(raw) {
  var input = String(raw || "").trim();
  var errBox = $("cmdError");
  errBox.hidden = true;
  if (!input) { errBox.textContent = "Type a command first - try help."; errBox.hidden = false; return; }
  state.history.push(input);
  state.histIdx = state.history.length;
  print("learner@tousi-lab:" + shortCwd() + "$ " + input, "echo");
  var lines = runCommand(input);
  lines.forEach(function (l) {
    if (l.cls === "__clear__") $("output").innerHTML = "";
    else print(l.text, l.cls);
  });
  completeLessonsFor(input.split(/\s+/)[0].toLowerCase());
  updatePrompt();
}

function renderLessons() {
  var ol = $("lessonList");
  ol.innerHTML = "";
  LESSONS.forEach(function (l) {
    var li = document.createElement("li");
    if (state.doneLessons[l.id]) li.className = "done";
    li.innerHTML = "<span class='lessonTag'>" + (state.doneLessons[l.id] ? "DONE" : "TODO") + "</span> " +
      "<span class='lessonTitle'>" + esc(l.title) + "</span><br>Run <code>" + esc(l.cmd) + "</code>. " + esc(l.detail);
    ol.appendChild(li);
  });
}
function quizCorrectCount() {
  return QUIZ.filter(function (q, i) { return state.quizDone[i] === true; }).length;
}
function renderProgress() {
  var lessonsDone = LESSONS.filter(function (l) { return state.doneLessons[l.id]; }).length;
  var quizDone = quizCorrectCount();
  var pct = Math.round(((lessonsDone + quizDone) / (LESSONS.length + QUIZ.length)) * 100);
  $("progressBar").style.width = pct + "%";
  $("progressText").textContent = lessonsDone + " of " + LESSONS.length + " lessons done, quiz " + quizDone + " of " + QUIZ.length + " (" + pct + "%)";
  $("quizScore").textContent = "Score: " + quizDone + "/" + QUIZ.length;
  renderLessons();
}
function renderQuiz() {
  var q = QUIZ[state.quizIdx];
  $("quizQ").textContent = "Q" + (state.quizIdx + 1) + ". " + q.q;
  $("quizFeedback").textContent = state.quizDone[state.quizIdx] ? "Already answered correctly." : "";
  var wrap = $("quizOptions");
  wrap.innerHTML = "";
  q.options.forEach(function (opt, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = opt;
    b.addEventListener("click", function () {
      if (i === q.answer) {
        b.className = "correct";
        state.quizDone[state.quizIdx] = true;
        save();
        $("quizFeedback").textContent = "Correct. " + q.why;
      } else {
        b.className = "wrong";
        $("quizFeedback").textContent = "Not quite. " + q.why;
      }
      renderProgress();
    });
    wrap.appendChild(b);
  });
}

function init() {
  var chips = ["help", "ls -la", "whoami", "chmod 600 secret.key", "netstat", "grep FAILED logs/auth.log", "ssh learner@lab.local", "ps", "history"];
  var wrap = $("chips");
  chips.forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = c;
    b.addEventListener("click", function () { execute(c); $("cmdInput").focus(); });
    wrap.appendChild(b);
  });
  print("TOUSI security lab - SIMULATED terminal. Nothing runs on a real system.", "note");
  print("Type help to see commands, or click a chip below.");
  $("cmdForm").addEventListener("submit", function (e) {
    e.preventDefault();
    execute($("cmdInput").value);
    $("cmdInput").value = "";
  });
  $("cmdInput").addEventListener("keydown", function (e) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (state.histIdx > 0) { state.histIdx--; $("cmdInput").value = state.history[state.histIdx] || ""; }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (state.histIdx < state.history.length) { state.histIdx++; $("cmdInput").value = state.history[state.histIdx] || ""; }
    } else if (e.key === "Tab") {
      e.preventDefault();
      var val = $("cmdInput").value.trim().toLowerCase();
      var match = Object.keys(COMMANDS).filter(function (k) { return k.indexOf(val) === 0; });
      if (val && match.length === 1) $("cmdInput").value = match[0] + " ";
      else if (val && match.length > 1) print("Matches: " + match.join("  "), "note");
    }
  });
  $("btnClear").addEventListener("click", function () { $("output").innerHTML = ""; });
  $("btnReset").addEventListener("click", function () {
    state.doneLessons = {}; state.quizDone = {}; state.quizIdx = 0;
    save(); renderProgress(); renderQuiz();
    print("Progress reset.", "note");
  });
  $("btnQuizNext").addEventListener("click", function () {
    state.quizIdx = (state.quizIdx + 1) % QUIZ.length;
    renderQuiz();
  });
  updatePrompt();
  renderProgress();
  renderQuiz();
}
document.addEventListener("DOMContentLoaded", init);
window.TOUSI249 = { runCommand: runCommand, COMMANDS: COMMANDS, LESSONS: LESSONS, QUIZ: QUIZ, state: state, execute: execute };
