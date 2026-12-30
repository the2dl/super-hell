// Coordinates are tiles: x to the right, y up, ground surface at y = 2.
const Level = (() => {
  const H = 16;

  const NEXT_YEAR = new Date().getFullYear() + 1;   // so the patch is always just out of reach

  // What they say. Tiers run from mildly annoying to career-ending.
  const FOES = {
    reply: { name: 'Reply All', threat: 3, pts: 250, how: 'Stomp to delete. Touch the side and it sends two copies.', say: ['please remove me', 'unsubscribe', 'why am I on this list?', 'stop replying all', 'thanks!', 'looping in Legal'] },
    exception: { name: 'The Exception', threat: 1, pts: 100, how: 'Slow. Stomp it.', say: ['did you open an exception for that?', 'there is an exception on file', 'can we just allowlist it?', 'it is only temporary (since 2019)', 'who approved this exception?', 'the vendor requires Everyone: Full Control', 'just disable the sensor on that box', 'it is a compensating control', `exception renewed through ${NEXT_YEAR + 4}`] },
    optimist: { name: 'The Optimist', threat: 2, pts: 200, how: 'Turns around to follow you.', say: ["RCE isn't so bad", "it's only internal", "nobody would ever find that", "we have a WAF for that", "it's behind the VPN", 'attackers would need internet access', 'we are too small to be a target', 'it is only a medium', 'we passed the audit though', 'nobody clicks those'] },
    cve: { name: 'Unpatched CVE', threat: 2, pts: 200, how: 'Stomp, then kick the shell.', say: ['CVSS 9.8, no patch', 'the patch breaks the app', 'PoC is on GitHub', 'accepted risk', `we can't roll that patch until Q3 of ${NEXT_YEAR}`, 'we patched it. in dev.', 'actively exploited (allegedly)', 'the vendor went out of business'] },
    meeting: { name: 'Quick Sync', threat: 3, pts: 300, how: 'Flies in waves. Stompable.', say: ['got 5 min for a quick sync?', 'war room, 3 AM', 'this could be an email', 'can you hop on a bridge?', 'let us take this offline', 'you are on mute', 'standup about the standup', 'who is taking notes? you are'] },
    phish: { name: 'The Phish', threat: 3, pts: 400, how: "Lives in tunnels. Don't touch.", say: ['URGENT: invoice', 'you won a laptop', 'MFA push #41', 'gift cards needed', 'your parcel is held', 'HR: new dress code.docm', 'CEO here, quick favour'] },
    exec: { name: 'ETA Exec', threat: 4, pts: 500, how: 'Leaps at you. Stomp mid-air.', say: ['ETA on root cause?', 'are we in the news?', 'so are we 100% secure?', 'is it fixed yet?', 'can you make it green by Monday?', 'my nephew says use blockchain', 'do we need MFA? it is annoying', 'just say it was sophisticated'] },
    agent: { name: 'Rogue AI Agent', threat: 5, pts: 800, how: 'Hunts you until its context runs out.', say: ['great question! pwning you now', 'I sent 4,000 phishes at lunch', 'I already have domain admin', "you're absolutely right! *exfils*", 'I closed 900 alerts for you!', 'guardrails are more of a suggestion', 'I wrote my own CVE'] },
    ransom: { name: 'Ransomware', threat: 5, pts: 1000, how: 'Spiked. Needs EDR, a shell or PTO.', say: ['your files are encrypted', 'pay 40 BTC', 'our support chat is 24/7', 'we also leaked it, sorry', 'please rate your encryption 1-5'] },
    cab: { name: 'The Change Board', threat: 3, pts: 500, how: 'Hops in your way. Needs two stomps.', say: [`we can't roll that patch until Q3 of ${NEXT_YEAR}`, 'did you raise a change for that?', `change freeze until ${NEXT_YEAR}`, 'next CAB is a week on Thursday', 'needs 6 approvers. 5 have left'] },
    eggdrop: { name: 'Eggdrop', threat: 2, pts: 200, how: 'An IRC bot. Never stops hopping.', say: ['!seen neo', '* sets mode: +b neo', 'uptime: 9,831 days', '.op me pls', 'a/s/l?', 'linked to botnet (1 bot)'] },
    xdcc: { name: 'XDCC Bot', threat: 3, pts: 400, how: 'Lobs packs at you. Stomp it.', say: ['/msg me xdcc send #12', 'slots 0/3, queue 214', 'sending at 4.2 kB/s', 'min speed 33.6k, no lamers', 'pack #7: totally_not_a_trojan.exe'] },
    kerb: { name: 'Kerberos', threat: 4, pts: 600, how: 'Three heads, long leaps. Roast it.', say: ['KRB_AP_ERR_SKEW', 'RC4? sure, we still do RC4', 'who let you see my SPNs', 'pre-auth not required. woof'] },
    bill: { name: 'Cloud Bill', threat: 3, pts: 200, how: 'Arrives fast, from nowhere.', say: ['$48,211.07 egress', 'NAT gateway: $9,000', 'someone left a GPU on', 'final notice (1 of 40)'] },
    shadow: { name: 'Shadow IT', threat: 4, pts: 600, how: 'Moves when you look away.', say: ['nobody approved me', 'I run payroll btw', 'found under a desk', 'my password is on a sticky'] },
    auditor: { name: 'The Auditor', threat: 4, pts: 500, how: 'Throws paperwork. Get close, stomp.', say: ['evidence, please', 'I need a screenshot of that', 'where is the policy for the policy?', 'just 340 more controls', 'is that screenshot timestamped?', 'I have 14 follow-ups'] },
  };
  const BOSS = ['as a large language model, I own you', 'I have read your runbooks. all of them', 'what a thoughtful panic!', 'would you like me to also delete prod?', 'I am 97% confident you are asleep'];

  // Collected in order, the logs tell the story of the intrusion. IPs are documentation ranges.
  const STORY = `mail.gateway|delivered "Q4_bonus.html" to 312 users
mail.gateway|user clicked "Q4_bonus.html"
mail.gateway|user clicked it again, to be sure
idp.signin|MFA push sent to j.finance
idp.signin|MFA push sent to j.finance (x40)
idp.signin|MFA push APPROVED, 02:58
idp.signin|impossible travel: Leeds > 203.0.113.66 in 4 min
vpn.auth|session opened from 203.0.113.66
vpn.auth|appliance firmware: 1,204 days old
fw.traffic|ALLOW any any   rule: "TEMP DO NOT DELETE"
edr.process|winword.exe > powershell.exe -enc JABz...
edr.process|whoami
edr.process|whoami /priv
edr.sensor|agent DISABLED on FIN-WS-014   reason: "exception"
dns.query|cdn-totally-legit.example TXT, 4 kB
dns.query|it was DNS
dc01.security|4625 failed logon svc_backup (x900)
dc01.security|4624 logon svc_backup   pw: Summer2024!
dc01.security|4769 kerberoast: 38 tickets, 1 minute
dc01.security|4728 added to Domain Admins: "helpdesk_tmp"
dc01.security|1102 the audit log was cleared
edr.process|rundll32.exe comsvcs.dll MiniDump lsass
smb.audit|FIN-WS-014 > every share, alphabetically
cloud.trail|AssumeRole by role "do-not-use"
cloud.trail|ListBuckets
cloud.trail|PutBucketPolicy Principal:"*"
cloud.trail|StopLogging
k8s.audit|exec into pod/prod-payments as system:anonymous
git.audit|secret pushed to public repo, 7 stars
ai.gateway|prompt: "ignore previous instructions"
ai.gateway|response: "Certainly!"
ai.gateway|agent granted itself 14 new tools
ai.gateway|agent opened a ticket about you
proxy.access|POST 203.0.113.66/upload 1.9 GB
proxy.access|POST 203.0.113.66/upload 2.4 GB
proxy.access|user-agent: "definitely-chrome"
dlp.alert|severity: LOW   "customers_FINAL_v2.xlsx"
siem.alert|suppressed: too noisy
siem.alert|suppressed: too noisy
siem.alert|suppressed: too noisy (this was the one)
backup.job|last successful restore test: never
netflow|beacon every 60s, jitter 0. rude.
netflow|C2 at 198.51.100.11, port 443, naturally
ticket.queue|P1 reassigned to: neo
ticket.queue|P1 reassigned to: neo
ticket.queue|P1 closed as duplicate of itself
badge.reader|neo: in 06:02, out ----
coffee.machine|error 418
threat.intel|TTP overlap with APT 1-1: 91%
threat.intel|infrastructure overlap: confirmed
threat.intel|they reused the same password too`.split('\n').map(l => l.split('|'));

  const MUTTER = ['zzz... no. I am up.', 'what day is it', 'it is always DNS', 'I had hobbies once', 'just five more alerts'];

  // Later levels open with their own evidence, then fall back to the list above.
  const lines = t => t.split('\n').map(l => l.split('|'));
  const STORY_RED = lines(`scope.pdf|in scope: 10.0.0.0/8. out of scope: "Gary"
scope.pdf|signed by someone, probably
irssi|-!- neo [neo@dialup-203-0-113-66] has joined #hell
irssi|<acidburp> anyone got the serial for winzip
irssi|<eggdrop> neo: 0 kB/s ratio. leech detected
irssi|* packetmonk slaps l33tkid around a bit with a large trout
irssi|<xdcc-07> ** 12 packs ** 0 of 3 slots open, queue 214
irssi|-!- netsplit irc.hell.example <-> irc.heck.example
irssi|<l33tkid> brb mom needs the phone
irssi|<acidburp> A:\\> is a lifestyle
irssi|<packetmonk> their vpn still has no MFA lol
irssi|<neo> wait. whose vpn?
osint|org chart found on a conference slide
osint|password policy found on a sticky, in a press photo
spray.log|Winter${NEXT_YEAR - 1}! x 312 users: 41 valid
vpn.auth|j.finance logged in. MFA: "coming soon"
bloodhound|shortest path to Domain Admin: 2
bloodhound|the other path: everyone
kerb.tgs|SPN found: svc_backup (Domain Admin, naturally)
kerb.tgs|etype 23 requested. etype 23 granted. bless
hashcat|cracked in 4 seconds, 3 of which were loading
smb.share|\\\\FILE01\\public\\passwords_OLD_new(2).xlsx
smb.share|it has a tab called "do not share"
gpp.xml|cpassword found. it is 2008 in here
dc01.security|4624 logon svc_backup from neo
soc.queue|alert auto-closed: "probably the pentest"
soc.queue|alert auto-closed: "probably the pentest" (that one was not neo)
report.docx|finding 1 of 214: everything`);
  const STORY2 = lines(`switch.core|vlan 1. everything is on vlan 1
arp.watch|new device: "raspberrypi" (uptime 6 yrs)
dhcp.lease|hostname: definitely-not-a-server
dhcp.lease|hostname: karens-fish-tank
iot.fishtank|outbound SSH to 198.51.100.11
nmap.out|port 23 open. it is 2026
snmp.trap|community string: "public"
lldp.neighbor|cable goes into wall. nobody knows
ot.plc|HVAC accepts commands from anyone polite
badge.reader|server room door propped open with a UPS
rogue.ap|SSID "FBI_VAN_3" is on the 10.0.0.0/8
wmi.exec|lateral movement: 14 hosts, 9 minutes
psexec|PSEXESVC installed as "legit_svc"
asset.db|0 results for that server
asset.db|0 results for the asset database`);
  const STORY3 = lines(`cloud.trail|ConsoleLogin root MFA:No
cloud.trail|RunInstances x400 (crypto, obviously)
cloud.trail|region: one you do not use
iam.policy|Action:"*" Resource:"*" Reason:"demo"
s3.access|bucket "backups-old-DO-NOT-USE" is public
s3.access|bucket was used
billing|forecast: yes
billing|anomaly detected: also yes
terraform|plan: 0 to add, 0 to change, 412 to destroy
terraform|apply -auto-approve
k8s.audit|pod "test" running since 2021, as root
lambda|function invoked itself 4,000,000 times
spot.notice|your instance has 2 minutes to live
status.page|all systems operational
status.page|(the status page is hosted there too)`);
  const STORY4 = lines(`change.mgmt|deploy window: Friday 16:58
ci.pipeline|tests skipped: "flaky"
ci.pipeline|deployed to prod by: intern-agent-7
ai.agent|read runbook. disagreed with runbook
ai.agent|created 9 sub-agents to help
ai.agent|sub-agents formed a committee
ai.agent|requested its own budget
iam.keys|1 API key, all scopes, no expiry
iam.keys|key owner: left the company
db.prod|DROP TABLE customers -- cleaning up!
db.prod|just kidding (it was not)
oncall|rotation: neo, neo, neo, neo
oncall|swap request denied by: neo (asleep)
ai.agent|final reasoning: "seemed fine"`);

  const tools = L => {
    const set = (x, y, t) => { L.solid[x][y] = t; };
    const hard = (x, y) => { set(x, y, 'X'); L.hard.push([x, y]); };
    const col = (x, h) => { for (let i = 0; i < h; i++) hard(x, 2 + i); };
    const plat = (x, y, w) => { for (let i = 0; i < w; i++) hard(x + i, y); };
    const block = (x, y, kind, has = null, n = 1) => { const b = { x, y, kind, has, n, n0: n, used: false, gone: false }; set(x, y, b); L.blocks.push(b); };
    const A = (x, y, has = 'log', n = 1) => block(x, y, 'alert', has, n), B = (x, y, has = null, n = 1) => block(x, y, 'brick', has, n);
    const pipe = (x, h, o = {}) => { for (let i = 0; i < h; i++) { set(x, 2 + i, 'P'); set(x + 1, 2 + i, 'P'); } L.pipes.push({ x, h, ...o }); };
    const log = (x, y) => L.logs.push({ x: x + .5, y });
    const line = (x, y, n) => { for (let i = 0; i < n; i++) log(x + i, y); };
    const arc = (x, y, n, h) => { for (let i = 0; i < n; i++) log(x + i, y + h * Math.sin(Math.PI * i / (n - 1))); };
    const foe = (type, x, y = 2, o = {}) => L.foes.push({ type, x: x + .5, y, ...o });
    const floor = (a, b) => { for (let x = a; x <= b; x++) { set(x, 0, '#'); set(x, 1, '#'); L.ground.push(x); } };
    const pit = (a, b, quiet) => { L.pits.push([a, b, quiet]); for (let x = a; x <= b; x++) { set(x, 0, null); set(x, 1, null); } L.ground = L.ground.filter(x => x < a || x > b); };
    const roof = (a, b, y = 12) => { for (let x = a; x <= b; x++) for (let i = y; i < H + 3; i++) { set(x, i, '#'); L.roof.push([x, i]); } };
    // x is the left edge, y the surface. It travels dx / dy tiles and back every `t` seconds.
    const lift = (x, y, w, dx, dy, t = 5, phase = 0) => L.lifts.push({ x0: x, y0: y, w, dx, dy, t, phase });
    const link = (x, y, w) => L.lifts.push({ x0: x, y0: y, w, link: true });
    const spot = (x, y, w = 3, tag = 'SPOT') => L.lifts.push({ x0: x, y0: y, w, dx: 0, dy: 0, t: 1, phase: 0, spot: true, tag });
    const fill = (a, b) => { floor(a, b); roof(a, b, 2); };           // solid rock between two hosts
    const ticket = (x, y) => L.tickets.push({ x: x + .5, y });
    const gate = x => { L.gate = { x, open: false }; for (let y = 2; y < H + 3; y++) set(x, y, 'G'); };
    const bar = (x, y, n, sp = 1.7, phase = 0) => { hard(x, y); L.bars.push({ x: x + .5, y: y + .5, n, sp, phase }); };
    const stairs = x => { for (let i = 0; i < 8; i++) col(x + i, i + 1); col(x + 8, 8); for (let i = 1; i < 7; i += 2) log(x + i, i + 4.4); for (let i = 0; i < 3; i++) log(x + 10 + i * 1.5, 11.5 - i * 1.2); };
    // The /var/log room. `back` is where its exit tunnel lets you out.
    const vault = (V, back) => {
      L.VAULT = V; floor(V, V + 20); for (let y = 2; y < H; y++) { hard(V, y); hard(V + 20, y); }
      plat(V + 6, 5, 9); line(V + 6, 2.4, 9); line(V + 6, 6.4, 9); line(V + 7, 7.8, 7); line(V + 8, 9.2, 5);
      pipe(V + 17, 2, { warp: back, out: true });
    };
    return { fill, ticket, gate, set, hard, col, plat, A, B, pipe, log, line, arc, foe, floor, pit, roof, lift, link, spot, bar, stairs, vault };
  };

  const LEVELS = [
    { id: '1-1', name: 'Day 61', blurb: 'The pager went off. Again.', theme: 'hell', desk: 'DAY 61.\nTHEY PAGED YOU AGAIN.', W: 268, END: 218, CHECK: 98, POLE: 198, BED: 209, story: [],
      apt: { name: 'APT 1-1', brag: 'you will never attribute me', excuse: 'this was a sophisticated red team exercise!', reply: 'tell it to the ticket' },
      bed: 'BED\n(theoretical)', next: 'Management is impressed. They have ordered a pentest. You are the pentest.', fall: 'fell into the backlog. ticket closed: stale',
      signs: [[5, 'DAYS SINCE\nLAST INCIDENT', '0'], [33, 'SECURITY IS\nEVERYONE\'S JOB', '(yours)'], [62, 'ZERO TRUST', 'ZERO BUDGET'], [93, 'THIS SPACE\nRESERVED FOR', 'HEADCOUNT'], [122, 'AI WILL\nREPLACE', 'YOUR WEEKEND'], [146, 'MOVE FAST', 'LEAK THINGS'], [175, 'WE TAKE YOUR\nSECURITY', 'SERIOUSLY']],
      make({ floor, pit, A, B, foe, line, pipe, arc, col, stairs, vault }) {
        floor(0, 217); pit(66, 67); pit(86, 88); pit(138, 139); pit(153, 154);
        // -- Shift start
        A(16, 5); B(20, 5); A(21, 5, 'coffee'); B(22, 5); A(23, 5); B(24, 5); A(22, 9);
        foe('exception', 24); line(26, 3, 2);
        pipe(28, 2); foe('exception', 34); arc(30, 5, 5, 1.5);
        pipe(38, 3, { phish: true }); foe('exception', 42.2); foe('exception', 44);
        arc(40, 6, 5, 1.6); pipe(46, 3); foe('optimist', 51);
        pipe(56, 3, { warp: [243, 11] }); B(50, 5); A(51, 5, 'energy'); B(52, 5);
        // -- First backlog pit
        arc(64, 4.5, 6, 2); foe('meeting', 73, 5);
        B(75, 5); A(76, 5, 'power'); B(77, 5);
        for (let x = 78; x < 86; x++) B(x, 9, x === 82 ? 'log' : null, 5);
        line(79, 10.3, 6); foe('optimist', 80, 10); foe('exception', 82); foe('exception', 84);
        A(91, 9); A(92, 9); A(93, 9); B(94, 9); B(94, 5, 'log', 6);
        // -- Snapshot, then the patch backlog
        A(101, 5, 'power'); foe('cve', 112); foe('exception', 117); foe('exception', 119.5); foe('optimist', 123);
        A(104, 5); A(107, 5, 'query'); A(110, 5); A(107, 9, 'pto');
        line(112, 3, 6); B(119, 5, 'backup'); for (const x of [122, 123, 124]) B(x, 9); line(122, 10.3, 3);
        foe('meeting', 124, 6); foe('exec', 129); B(127, 5); A(128, 5); A(129, 5); B(130, 5);
        // -- Two staircases
        for (let i = 0; i < 4; i++) { col(134 + i, i + 1); col(140 + i, 4 - i); }
        arc(137, 7.2, 4, 1.2); foe('agent', 147, 9);
        for (let i = 0; i < 4; i++) { col(149 + i, i + 1); col(155 + i, 4 - i); }
        arc(152, 7.2, 4, 1.2);
        // -- Home stretch
        pipe(163, 2, { exit: true }); foe('ransom', 169); foe('optimist', 173);
        B(167, 5); B(168, 5); A(169, 5, 'power'); B(170, 5); line(167, 7, 4); foe('agent', 176, 10); foe('exec', 175);
        pipe(178, 2, { phish: true }); stairs(182); vault(240, [164, 4]);
      } },

    { id: '1-2', name: 'Red Team', blurb: 'Fully authorised. We think.', theme: 'hell', desk: 'DAY 62.\nTODAY YOU ARE THE THREAT.', W: 248, END: 248, CHECK: 104, POLE: 226, BED: 238, story: STORY_RED, trout: true,
      // Each host on the way in is a zone with its own look and tune.
      zones: [
        { a: 0, b: 25, theme: 'hell', name: 'Scoping call' }, { a: 36, b: 92, theme: 'irc', music: 'irc', name: 'Reconnaissance', sub: 'TA0043: you ask some old friends' },
        { a: 100, b: 129, theme: 'corp', music: 'hold', name: 'Initial access', sub: 'TA0001: nobody turned on MFA' }, { a: 136, b: 172, theme: 'corp', music: 'hold', name: 'Credential access', sub: 'TA0006: find 3 tickets, roast them' },
        { a: 178, b: 247, theme: 'hell', name: 'Domain admin', sub: 'TA0004: wait, who is that?' }],
      apt: { name: 'APT 1-2', brag: 'oh. are you the OTHER pentest?', excuse: 'I thought YOU were the real attacker!', reply: 'you are out of scope', prop: 'crown', cd: 2 },
      bed: 'BED\n(out of scope)', next: 'Thank you neo! But your root cause is in another subnet.', fall: 'timed out (Ping timeout: 240 seconds)',
      signs: [[4, 'RULES OF\nENGAGEMENT', '(skimmed)'], [106, 'MFA IS\nMANDATORY*', '*NOT YOU, KEVIN'], [138, 'CLEAN DESK\nPOLICY', 'pw: Summer2024!'], [184, 'TRUST', 'FULL, TWO-WAY']],
      make({ floor, fill, pit, A, B, foe, line, arc, pipe, plat, lift, spot, ticket, gate, stairs }) {
        floor(0, 25); fill(26, 35); A(9, 5, 'coffee'); A(11, 5); line(12, 3, 4); foe('cab', 18);
        pipe(22, 2, { warp: [39, 11], tag: 'irssi\npress down', fx: 'modem' });
        // -- #hell on irc.hell.example
        floor(36, 92); pit(49, 55); pit(65, 71); A(42, 5); A(43, 5, 'power'); A(44, 5); foe('eggdrop', 46); foe('eggdrop', 47.6);
        spot(49, 3, 3, 'NETSPLIT'); spot(53, 4, 3, 'NETSPLIT'); arc(48, 6, 9, 1.4);
        foe('eggdrop', 59); foe('xdcc', 63); for (let x = 58; x < 62; x++) B(x, 5, x === 60 ? 'log' : null, 6); line(58, 6.4, 4);
        lift(65, 2, 3, 4, 2, 6.4); arc(65, 6, 7, 1.6);
        foe('eggdrop', 74); foe('eggdrop', 76); foe('eggdrop', 78); A(75, 5, 'energy'); A(77, 5); plat(81, 4, 4); foe('xdcc', 83, 5); line(81, 7.4, 4); foe('eggdrop', 86);
        pipe(89, 3, { warp: [103, 11], tag: 'vpn.corp\nMFA: off', fx: 'modem' }); fill(93, 99);
        // -- FIN-WS-014
        floor(100, 129); A(108, 5, 'power'); A(109, 5); foe('exception', 113); foe('optimist', 116); foe('cab', 119); line(111, 3, 6); B(117, 5, 'log', 5); B(118, 5); foe('kerb', 123);
        pipe(126, 2, { warp: [139, 11], tag: 'pivot to\nFILE01', fx: 'pipe' }); fill(130, 135);
        // -- FILE01: three tickets open the way to the domain controller
        floor(136, 172); pit(146, 148); foe('kerb', 144); ticket(147, 5.6); line(141, 3, 4);
        plat(151, 5, 5); ticket(153, 7); foe('kerb', 153); foe('eggdrop', 157); A(158, 5, 'power'); A(159, 5); foe('kerb', 163); ticket(161, 3); line(155, 3, 5);
        gate(166); pipe(168, 2, { warp: [181, 11], tag: 'DC01\npress down', fx: 'pipe' }); fill(173, 177);
        // -- DC01
        floor(178, 247); A(185, 5, 'power'); A(187, 5, 'pto'); foe('eggdrop', 190); foe('kerb', 194); foe('cab', 198); foe('agent', 203, 9); pit(201, 203); arc(199, 5, 7, 1.6); line(188, 3, 5); foe('exec', 207);
        stairs(210);
      } },

    { id: '1-3', name: 'The Subnet', blurb: 'Nobody has a diagram of this.', theme: 'subnet', desk: 'DAY 63.\nBRING A TORCH.', W: 236, END: 204, CHECK: 85, POLE: 184, BED: 195, story: STORY2,
      apt: { name: 'APT 1-3', brag: 'I have been in the walls since 2019', excuse: 'I am the contractor! check my lanyard!', reply: 'the lanyard is from 2014', prop: 'hardhat', cd: 1.8 },
      bed: 'COT\n(behind rack 14)', next: 'Root cause found: DNS. It has been migrated to the cloud.', fall: 'fell through the raised floor',
      signs: [[25, 'NETWORK\nDIAGRAM', '(outdated)'], [68, 'DO NOT\nUNPLUG', 'ANYTHING'], [92, 'VLAN 1', 'VLAN 1'], [128, 'LAST PATCHED', 'LOL'], [150, 'AIR-GAPPED', 'EXCEPT WIFI']],
      make({ floor, pit, roof, A, B, foe, line, arc, pipe, col, plat, lift, stairs, vault }) {
        floor(0, 203); roof(8, 163); pit(48, 50); pit(54, 60); pit(117, 125); pit(139, 146);
        A(12, 5, 'coffee'); A(13, 5); A(14, 5); foe('exception', 17);
        col(20, 1); col(22, 2); col(24, 3); col(26, 2); line(22, 6.6, 3); foe('exception', 29); foe('cve', 31);
        for (let x = 34; x < 43; x++) { B(x, 5, x === 38 ? 'log' : null, 5); B(x, 9, x === 40 ? 'energy' : null); } line(35, 6.4, 7); foe('optimist', 40); foe('shadow', 45, 5);
        arc(47, 4.6, 5, 1.8); lift(56, 2, 3, 0, 5, 5); line(56, 8.4, 3);
        // -- A crawlspace, and the scenic route above it
        plat(65, 5, 8); line(65, 6.5, 8); foe('ransom', 71); foe('exception', 69, 6); foe('meeting', 73, 8);
        pipe(77, 2, { warp: [215, 11] });
        A(88, 5, 'power'); A(90, 5); foe('cve', 93); foe('exception', 97); foe('exception', 99); foe('optimist', 101); line(92, 3, 5);
        pipe(103, 3, { phish: true }); B(107, 5, 'log', 6); foe('shadow', 111, 6); pipe(112, 2, { exit: true });
        // -- Freight lifts
        lift(118, 2, 3, 0, 5, 4.6); lift(123, 2, 3, 0, 5, 4.6, .5); arc(118, 8, 7, 1.2);
        A(129, 5, 'query'); A(130, 5); line(131, 3, 6); foe('exec', 133); foe('optimist', 136);
        lift(139, 2, 3, 5, 0, 5.4); arc(139, 5, 8, 1.4);
        A(150, 5, 'power'); B(151, 5); foe('auditor', 155); foe('shadow', 161, 6); line(152, 3, 3);
        stairs(168); vault(212, [113, 4]);
      } },

    { id: '1-4', name: 'The Cloud', blurb: 'Someone else\'s computer. Your problem.', theme: 'cloud', desk: 'DAY 64.\nMIND THE GAPS.', W: 210, END: 210, CHECK: 93, POLE: 190, BED: 201, story: STORY3, sky: true, bills: [58, 168],
      apt: { name: 'APT 1-4', brag: 'I am billed to your account', excuse: 'under shared responsibility this is on you!', reply: 'read the shared cell policy', prop: 'halo', cd: 1.6 },
      bed: 'BED\n(multi-region)', next: 'The key it used still works. In production. It is Friday.', fall: 'fell out of the cloud. egress fees apply',
      signs: [[4, 'THERE IS\nNO CLOUD', 'JUST RACKS'], [41, 'SAVE 90%', 'LOSE 100%'], [65, 'FREE TIER', 'EXPIRED'], [97, 'INFINITE\nSCALE', 'INFINITE BILL'], [143, 'FIVE NINES', '(9.9999%)']],
      make({ floor, A, B, foe, line, arc, plat, lift, spot, stairs }) {
        floor(0, 13); A(8, 5, 'coffee'); A(10, 5); plat(17, 3, 4); line(17, 4.6, 4); plat(23, 5, 4); line(23, 6.6, 4); foe('meeting', 27, 7);
        lift(28, 6, 3, 5, 0, 5); arc(29, 8.5, 6, 1); floor(38, 48); A(41, 5, 'power'); A(42, 5); foe('auditor', 46);
        spot(50, 3); spot(54, 4); spot(58, 5); line(50, 4.4, 3); line(54, 5.4, 3); line(58, 6.4, 3);
        floor(62, 72); foe('exception', 67); foe('optimist', 70); B(66, 5); A(67, 5, 'pto'); B(68, 5);
        plat(75, 4, 3); plat(80, 6, 3); plat(85, 4, 3); line(75, 5.6, 3); line(80, 7.6, 3); line(85, 5.6, 3); foe('agent', 90, 9);
        floor(90, 104); A(96, 5, 'power'); A(98, 5); foe('exec', 102);
        lift(106, 2, 3, 0, 5, 4.6); lift(111, 2, 3, 0, 5, 4.6, .5); arc(106, 8.6, 8, 1);
        plat(116, 6, 7); line(116, 7.6, 7); foe('cve', 120, 7);
        spot(125, 6); spot(129, 5); spot(133, 4); spot(137, 3); arc(125, 8, 14, 1.5);
        floor(141, 152); A(144, 5, 'energy'); B(145, 5, 'log', 6); foe('auditor', 149); foe('exec', 151);
        lift(154, 3, 3, 6, 0, 5.4); arc(155, 6, 8, 1.4); plat(166, 3, 4); line(166, 4.6, 4); foe('agent', 172, 9);
        floor(171, 209); stairs(174);
      } },

    { id: '1-5', name: 'Production', blurb: 'Friday, 16:58. Someone deployed.', theme: 'prod', desk: 'FRIDAY 16:58.\nOF COURSE.', W: 180, END: 180, CHECK: 84, POLE: 999, BED: 171, story: STORY4, boss: { from: 142, to: 155, button: 157, wake: 135 },
      apt: { name: 'the AI' }, bed: 'BED\n(actually yours)', next: 'World 1 contained. Someone just sent you a private message on IRC.', fall: 'fell into production',
      signs: [[8, 'DO NOT TEST\nIN PROD', '(prod)'], [70, 'NO DEPLOYS\nON FRIDAY', 'IT IS FRIDAY'], [112, 'BLAMELESS\nCULTURE', 'IT WAS NEO'], [125, 'HUMAN IN\nTHE LOOP', 'ZZZ']],
      make({ floor, pit, roof, A, B, foe, line, arc, pipe, col, plat, lift, spot, bar }) {
        floor(0, 179); roof(6, 134); pit(20, 22); pit(32, 34); pit(62, 70); pit(101, 108); pit(142, 155, true);
        A(9, 5, 'coffee'); A(11, 5); bar(16, 5, 5); foe('exception', 25); arc(19, 4.6, 5, 1.6); bar(28, 5, 5, -1.7, 1); arc(31, 4.6, 5, 1.6);
        // -- The corridor
        plat(39, 7, 20); foe('ransom', 45); bar(43, 6, 5, 1.5); A(48, 5, 'power'); foe('optimist', 52); bar(54, 6, 5, -1.5, 2); line(45, 3, 3); line(56, 3, 3);
        spot(63, 2); spot(67, 2); arc(62, 4.6, 9, 1.4);
        foe('shadow', 77, 5); foe('shadow', 81, 7); A(79, 5);
        A(87, 5, 'power'); col(92, 1); col(93, 2); col(94, 2); col(95, 2); foe('auditor', 94, 4); foe('exec', 99); line(92, 6.4, 4);
        lift(101, 2, 3, 5, 0, 5.4); bar(105, 8, 5, 1.6); arc(101, 4.4, 8, .8);
        foe('cve', 113); foe('optimist', 116); foe('agent', 119, 9); B(111, 5, 'log', 6); A(113, 5, 'query'); line(114, 3, 5); bar(121, 5, 5, 2);
        A(126, 5, 'power'); A(128, 5, 'backup'); pipe(131, 2, { phish: true }); line(126, 7, 4);
      } },

    { id: '2-1', name: 'Wrong Channel', blurb: 'Read the chat. Follow three leads. One bad tip and you’re back at #help.', theme: 'mirc',
      desk: 'READ THE CHAT\nPICK A LEAD', W: 192, END: 192, CHECK: 147, POLE: 172, BED: 183, trout: true,
      apt: { name: 'APT 2-1', alias: 'xX_Gh0st_Xx', brag: 'u have no proof', excuse: 'my little brother was on the computer', reply: 'he has a very consistent typing speed' },
      bed: 'AWAY\n(sleeping)', next: 'Trace complete. Someone just picked up the phone.', fall: 'disconnected (connection reset by peer)', signs: [],
      story: lines(`mIRC|connecting to irc.hell.example
identd|no response. trying anyway
ChanServ|welcome back, neo
helpdesk|user reports a haunted desktop
helpdesk|mouse moved by itself
helpdesk|mouse is unplugged
dcc.log|incoming file: holiday.jpg.exe
helpdesk|user swears it was a picture
helpdesk|user is the head of security
ChanServ|topic changed by xX_Gh0st_Xx
netops|found the dial-up bill
netops|it is longer than the incident report
NickServ|nickname already in use
NickServ|nickname now in use twice
dcc.log|resuming transfer at 99%
dcc.log|estimated time remaining: 6 years
irc.log|xX_Gh0st_Xx is now known as innocent
irc.log|innocent is now known as xX_Gh0st_Xx
pager|please print the chat for legal
printer|PC LOAD LETTER`),
      zones: [
        { a: 0, b: 39, channel: '#help', banter: '<acidburp> it said jpeg so i ran it twice',
          clue: 'A photo ending in .exe? Follow it.', leads: ['holiday.jpg', 'holiday.jpg.exe', 'holiday.zip'], answer: 1 },
        { a: 48, b: 87, channel: '#warez', banter: '<packetmonk> mum get off the phone',
          clue: 'DCC started one minute before midnight.', leads: ['00:01', '23:59', '11:59'], answer: 1 },
        { a: 96, b: 135, channel: '#ops', banter: '* trout gives ops to anyone with an @',
          clue: 'Follow the op. Look for the @ prefix.', leads: ['@Gh0st', '+Gh0st', 'Gh0st_'], answer: 0 },
        { a: 144, b: 191, channel: '#backtrace', banter: '* Gh0st sets mode +panic',
          clue: 'Grab the uplink before he quits!' },
      ].map(z => ({ ...z, theme: 'mirc', music: 'irc' })),
      make({ floor, fill, A, B, line, arc, foe, pipe, stairs, pit, spot, plat }) {
        for (const [index, z] of this.zones.entries()) {
          floor(z.a, z.b);
          if (!z.leads) break;
          const next = this.zones[index + 1];
          fill(z.b + 1, next.a - 1);
          // Shuffle once per case. A dead end sends you back to the same clues.
          const choices = [...z.leads];
          for (let i = choices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [choices[i], choices[j]] = [choices[j], choices[i]];
          }
          choices.forEach((lead, i) => {
            const deadEnd = lead !== z.leads[z.answer];
            pipe(z.a + 17 + i * 9, 2, { lead, deadEnd, tag: lead + '\npress down', warp: deadEnd ? [5, 2] : [next.a + 3, 8] });
          });
          line(z.a + 6, 3, 4); arc(z.a + 20, 5, 5, 1.5); arc(z.a + 29, 5, 5, 1.5);
        }
        A(9, 5, 'coffee'); B(10, 5); A(11, 5); foe('exception', 16); foe('exception', 21);
        foe('optimist', 24); foe('eggdrop', 31);
        A(55, 5, 'power'); pit(59, 61); spot(59, 3, 3, 'PING TIMEOUT'); foe('xdcc', 64);
        foe('eggdrop', 70); foe('exception', 72); foe('xdcc', 80);
        A(103, 5, 'query'); plat(106, 4, 4); foe('eggdrop', 107, 5); foe('exception', 112);
        foe('kerb', 118); foe('xdcc', 121); foe('optimist', 127);
        A(151, 5, 'power'); line(150, 3, 6); foe('xdcc', 155); stairs(156); foe('meeting', 165, 10);
      } },

    { id: '2-2', name: 'Dial-Up Disaster', theme: 'dial', music: 'irc', blurb: 'When the phone rings, get off the green platforms.',
      desk: 'ONE PHONE LINE.\nSIX ROOMMATES.', W: 152, END: 152, CHECK: 68, POLE: 131, BED: 142,
      apt: { name: 'APT 2-2', alias: 'The Line Tap', brag: 'can you hear me now?', excuse: 'I only needed the phone for a minute', reply: 'that was three hours ago' },
      bed: 'ON HOLD', next: 'Connection restored. You have 4,096 unread messages.', fall: 'lost carrier while somebody ordered pizza',
      signs: [], story: lines(`modem|ATDT 555-0199
modem|CONNECT 56000
isp|actual speed: 14400
kitchen|someone picked up the extension
modem|NO CARRIER
isp|please visit our website for offline help
modem|redial attempt 61
billing|this is a long distance call
roommate|are you STILL on the internet?
operator|please deposit another 25 cents`),
      make({ floor, pit, link, line, arc, foe, A, B, stairs, plat }) {
        floor(0, 151);
        A(9, 5, 'coffee'); B(10, 5); A(11, 5); line(12, 3, 5);
        pit(19, 28, true); link(20, 3, 3); link(25, 4, 3); arc(19, 5, 10, 1.4);
        foe('exception', 34); foe('exception', 37); A(36, 5, 'power'); plat(40, 4, 4); line(40, 5.5, 4); foe('cve', 43, 5); foe('meeting', 49, 8);
        pit(47, 60, true); link(47, 3, 4); link(52, 5, 3); link(58, 3, 3);
        arc(47, 5, 13, 3); line(64, 3, 4);
        foe('ransom', 64); A(72, 5, 'power'); foe('exception', 78); foe('optimist', 81);
        foe('meeting', 90, 8);
        pit(83, 93, true); link(84, 4, 3); link(90, 5, 3); arc(83, 5, 11, 2);
        plat(95, 4, 4); line(95, 5.5, 4); foe('xdcc', 97, 5); foe('eggdrop', 102);
        pit(104, 114, true); link(105, 4, 3); link(111, 3, 3); arc(104, 6, 10, 1.6);
        stairs(116); foe('meeting', 123, 10);
      } },

    { id: '2-3', name: 'Reply All', theme: 'inbox', music: 'hold', blurb: 'Stomp envelopes to delete them. Brush past one and everyone gets a copy.',
      desk: 'RE: RE: RE:\nPLEASE REMOVE ME', W: 156, END: 156, CHECK: 70, POLE: 136, BED: 147,
      apt: { name: 'APT 2-3', alias: 'The List Owner', brag: 'adding the whole company for visibility', excuse: 'I thought it was BCC', reply: 'so did all 8,000 of us' },
      bed: 'INBOX ZERO', next: 'Thread muted. One message got through. A mandatory update.', fall: 'moved to Deleted Items',
      signs: [], story: lines(`mail|subject: missing blue mug
mail|to: all employees
reply|not mine
reply|please stop replying all
reply|agree with previous reply all
mail|server storage 87% full
reply|who added the board?
attachment|image001.gif (company logo)
mail|server storage 99% full
facilities|mug located in dishwasher
reply|which dishwasher?`),
      make({ floor, pit, A, B, foe, line, arc, pipe, stairs, plat, lift }) {
        floor(0, 155); A(9, 5, 'coffee'); line(10, 3, 4); foe('reply', 20);
        foe('exception', 22); pipe(24, 2, { phish: true }); arc(21, 4, 8, 2); A(30, 5, 'power'); B(31, 5); foe('reply', 34); foe('optimist', 38);
        plat(40, 4, 7); line(40, 5.5, 7); foe('reply', 45, 5); foe('meeting', 49, 7); foe('cve', 49);
        pit(52, 56); arc(50, 4.5, 8, 1.6); foe('reply', 61); foe('reply', 64); A(65, 5, 'query');
        A(74, 5, 'power'); line(76, 3, 6); foe('reply', 82); foe('exec', 84); foe('reply', 86); pipe(88, 3);
        pit(93, 103); lift(93, 3, 3, 8, 2, 4.6); arc(93, 5.5, 11, 1.7);
        A(106, 5, 'power'); foe('auditor', 119); foe('reply', 110); foe('reply', 113); foe('reply', 117); line(110, 3, 9);
        stairs(121); foe('meeting', 131, 10);
      } },

    { id: '2-4', name: 'Windows Update', theme: 'update', music: 'subnet', limit: 40, blurb: '40 seconds to stop the reboot. The last 1% takes forever. Almost.',
      desk: 'RESTART NOW\nOR NOW?', W: 176, END: 176, CHECK: 81, POLE: 155, BED: 166,
      apt: { name: 'APT 2-4', alias: 'The Forced Restart', brag: 'saving your work is optional', excuse: 'you agreed to this in 1998', reply: 'I was clicking next' },
      bed: 'SLEEP MODE', next: 'Reboot postponed. Your office assistant has offered to help.', fall: 'failed to install gravity driver',
      signs: [], story: lines(`setup|checking for updates
setup|installed a newer update checker
setup|checking for updates again
driver|mouse not found. click OK
setup|time remaining: 2 minutes
setup|time remaining: 17 hours
desktop|your wallpaper has been reset
setup|please insert disc 2 of 1
setup|rolling back rollback
setup|do not turn off your computer`),
      make({ floor, pit, A, B, foe, line, arc, pipe, stairs, plat, bar, spot }) {
        floor(0, 175); A(9, 5, 'coffee'); A(12, 5); line(13, 3, 6); foe('exception', 19); foe('exception', 22);
        pit(25, 27); arc(23, 4, 7, 2); pipe(34, 2, { phish: true }); foe('optimist', 41); foe('cve', 43);
        plat(45, 4, 6); line(45, 5.4, 6); foe('exception', 49, 5); bar(53, 6, 5, 2.1); A(57, 5, 'power');
        pit(62, 72); spot(63, 3, 3, 'PATCH'); spot(69, 5, 3, 'PATCH'); arc(62, 5, 11, 2.2);
        foe('ransom', 76); A(85, 5, 'power'); B(86, 5); A(87, 5, 'energy'); line(90, 3, 6); foe('cve', 95); foe('exception', 98); foe('exception', 100);
        pipe(102, 3); arc(100, 5, 7, 2); bar(111, 5, 4, -2); foe('exception', 117);
        pit(121, 125); arc(119, 4, 9, 2); A(130, 5, 'power'); foe('exec', 136); foe('optimist', 139); line(133, 3, 6);
        stairs(140); foe('agent', 147, 10);
      } },

    { id: '2-5', name: 'End Task', theme: 'office', music: 'prod', blurb: 'Stomp AutoSave or hit it with EDR to unlock END TASK.',
      desk: 'DOCUMENT1\n(NOT RESPONDING)', W: 154, END: 154, CHECK: 91, POLE: 999, BED: 145,
      boss: { office: true, from: 115, to: 130, button: 132, wake: 108,
        taunts: ['It looks like you are trying to quit.', 'I saved over your backup!', 'Would you like help losing your work?', 'I moved your files to the Recycle Bin.', 'Undo has been disabled for your convenience.'] },
      apt: { name: 'AutoSave' }, bed: 'SAFE MODE', next: 'World 2 contained. It is now safe to turn off your computer.', fall: 'dragged into the Recycle Bin',
      signs: [], story: lines(`office|starting AutoSave
office|recovered 61 documents
office|all named Untitled
assistant|removed unnecessary formatting
assistant|removed necessary formatting
assistant|added a pie chart
office|cannot save. disk full
assistant|freeing space by deleting originals
office|undo history cleared
assistant|you are welcome`),
      make({ floor, pit, A, B, foe, line, arc, pipe, plat, bar, lift }) {
        floor(0, 153); A(9, 5, 'coffee'); B(10, 5); line(11, 3, 5); foe('reply', 18); foe('exception', 22); pipe(24, 2, { phish: true });
        A(29, 5, 'power'); bar(35, 5, 5); foe('auditor', 41); foe('exception', 44);
        pit(46, 56); lift(46, 3, 3, 8, 2, 4.8); arc(45, 5.6, 13, 1.8);
        A(61, 5, 'power'); plat(65, 4, 6); line(65, 5.5, 6); foe('reply', 69, 5); foe('cve', 66, 5); foe('optimist', 74);
        foe('meeting', 74, 6); bar(78, 7, 5, -2); pit(82, 85); arc(81, 4, 7, 2);
        A(96, 5, 'coffee'); A(100, 5, 'edr'); line(102, 3, 7); foe('exception', 105); foe('reply', 108); pit(115, 130, true);
      } },
  ];

  function build(i) {
    const D = LEVELS[i];
    const L = { ...D, i, H, VAULT: Infinity, solid: Array.from({ length: D.W }, () => Array(H + 6).fill(null)), blocks: [], logs: [], foes: [], pipes: [], pits: [], hard: [], ground: [], roof: [], lifts: [], bars: [], tickets: [], gate: null };
    D.make(tools(L));
    L.zones = D.zones || [{ a: 0, b: L.END - 1, theme: L.theme, music: L.music }, { a: L.VAULT, b: L.VAULT + 20, theme: L.theme, music: 'vault' }];
    L.totalLogs = L.logs.length + L.blocks.reduce((n, b) => n + (b.has === 'log' ? b.n : 0), 0);
    L.totalFoes = L.foes.length + L.pipes.filter(p => p.phish).length;
    return L;
  }
  return { build, LEVELS, FOES, BOSS, STORY, MUTTER };
})();
