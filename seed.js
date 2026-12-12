/* seed.js —— 补丁 T：朋友圈预置内容（镜像新增，原站没有此文件）
 *
 * 原站默认只有 6 条好友动态 + 几条"我"的旧动态，朋友圈看起来很空。
 * 本脚本在"首次访问"时，用原站自己的数据格式（IndexedDB: wx-store / keyval → datas）追加一批
 * "好友的朋友圈"，然后重载一次让原站重新读取。之后数据完全交给原站逻辑：点赞、评论、删除都按
 * 原站方式保存，本脚本不再介入（用 keyval 里的 mirrorSeed 标记记录已写入的条目 id）。
 *
 * - 不修改原站 JS/CSS；手机、桌面都生效。
 * - 联系人的 uuid / 头像是每个浏览器 profile 随机生成的，所以必须运行时从 cancelContact 读取。
 * - 原站每次启动都会把 datas / cancelContact 写回数据库，因此要等它初始化完成后再写入，再重载一次。
 */
(function () {
  'use strict';
  if (!window.indexedDB || !window.Promise) return;

  var DB = 'wx-store', STORE = 'keyval', KEY = 'datas', CONTACTS = 'cancelContact', FLAG = 'mirrorSeed';
  var VERSION = 1;
  var RELOAD_KEY = 'wxMirrorSeedReloaded';
  var START_DELAY = 1500;     // 等 ms 再开始：避开原站启动时对 datas 的写回
  var MAX_WAIT = 10000;       // 最多等多久（原站一直没初始化好就放弃）

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function uid() { var s = '', c = '0123456789abcdefghijklmnopqrstuvwxyz'; for (var i = 0; i < 24; i++) s += c.charAt(Math.floor(Math.random() * c.length)); return s; }
  function parseDate(str) { var m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(str || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime() : NaN; }
  function timeAgo(str, now) {   // 与原站显示规则一致：刚刚 / N分钟前 / N小时前 / 昨天 / N天前
    var t = parseDate(str); if (isNaN(t)) return '';
    var mins = Math.max(0, Math.floor((now - t) / 60000));
    if (mins < 1) return '刚刚';
    var a = new Date(now), b = new Date(t);
    var days = Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
    if (days <= 0) return mins < 60 ? mins + '分钟前' : Math.floor(mins / 60) + '小时前';
    return days === 1 ? '昨天' : days + '天前';
  }
  function stamp(minsAgo, now) {
    var d = new Date(now - minsAgo * 60000), mo = p2(d.getMonth() + 1), da = p2(d.getDate());
    return { year: d.getFullYear(), mon: mo, day: mo + '/' + da, dateStr: d.getFullYear() + '/' + mo + '/' + da + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) };
  }

  /* 预置内容：by / zan / msg 里用联系人的 wxid（原站内置，固定不变），运行时再换成真实的 uuid 和头像。
   * img 用镜像里原站自带的图片（static/media）。m = 几分钟前发布。 */
  var M = './static/media/';
  var IMG = { sign: M + '1.cb4d5c61406acd7a9d04.jpg', poster: M + '3.c8ea7f36cdea5415de74.jpg', rose: M + '4.7e0e46ab1e2b617afc09.jpg',
    draw: M + '5.45702866699dc3a9028f.jpg', cat: M + '6.ba9862385e9c37efa4cd.jpg', nut: M + '7.72c1aac29e925c8a9192.jpg' };
  var PLAN = [
    { m: 9, by: 'weini_dog', title: '楼下捡到一只小奶猫，太粘人了，有人想领养吗？<br/>先到先得，手慢无。', img: [IMG.cat], loc: '安庆市 · 菱湖公园',
      zan: ['ali_520', 'chengyan_8', 'banjinbaliang', 'li_wang_lin'], msg: [['ali_520', '好可爱！我想养'], ['chengyan_8', '已抱走，谢谢😄']] },
    { m: 36, by: 'ali_520', title: '刚买的玫瑰，一转头就被主子闻了个遍，这花到底是谁的？', img: [IMG.rose],
      zan: ['weini_dog', 'BoarCameliading_1', 'forEve_love'], msg: [['weini_dog', '猫：这花我承包了'], ['BoarCameliading_1', '好有爱']] },
    { m: 110, by: 'wxid_556jkl4urff', title: '加班到现在，楼下烧烤摊都收了。<br/>兄弟们，周末补上！', loc: '安庆市 · 迎江区',
      zan: ['tenderlip', 'wanghui66', 'banjinbaliang', 'live_1314520'], msg: [['banjinbaliang', '周六我请'], ['wxid_sdh1hjhjdfg', '来我摊上，给你留座']] },
    { m: 190, by: 'chengyan_8', title: '小侄女画的 Happy Everyday，贴了我一冰箱，新年愿望全在上面了', img: [IMG.draw],
      zan: ['forEve_love', 'zhaofangling', 'li_wang_lin', 'tenderlip', 'abcde_xyz'], msg: [['forEve_love', '画得真好'], ['li_wang_lin', '童真满满']] },
    { m: 300, by: 'tenderlip', title: '同行发的大会海报，三地万人场，今年是真卷', img: [IMG.poster], source: '视频号 · 美业圈',
      zan: ['jack_mik'], msg: [] },
    { m: 420, by: 'my_Autumnal', title: '冬天最幸福的事：一锅热汤，一本闲书，一整个不用出门的周末。', loc: '浙江 · 西湖',
      zan: ['BoarCameliading_1', 'live_1314520', 'test_wx', 'zhaofangling', 'forEve_love', 'banjinbaliang'], msg: [['BoarCameliading_1', '同感'], ['live_1314520', '缺一个热汤的锅']] },
    { m: 540, by: 'wxid_sdh1hjhjdfg', title: '今晚出摊，老位置北大街，烤串备足了，欢迎来撸串🍢', loc: '北大街·红星路2号',
      zan: ['wxid_556jkl4urff', 'banjinbaliang', 'bngj_354564422'], msg: [['wxid_556jkl4urff', '今晚必到'], ['banjinbaliang', '烤韭菜来两把']] },
    { m: 1560, by: 'banjinbaliang', title: '周六下午滨江球场打球，缺人，来的扣 1',
      zan: ['wxid_556jkl4urff'], msg: [['wxid_556jkl4urff', '1'], ['Boarding_1', '带我一个'], ['wxid_sdh1hjhjdfg', '打完来吃串']] },
    { m: 1680, by: 'bngj_354564422', title: '外婆家后山的板栗，刚打下来的，生吃脆甜', img: [IMG.nut], loc: '安庆市 · 桐城市',
      zan: ['tenderlip', 'chengyan_8', 'zhaofangling', 'li_wang_lin', 'forEve_love'], msg: [] },
    { m: 3060, by: 'jack_mik', title: '看完沉默了，原来这才是成年人最大的清醒', link: true, linkTitle: '人到中年才明白：真正拖垮你的，不是工作，而是这三个习惯',
      zan: ['test_wx', 'BoarCameliading_1'], msg: [['test_wx', '标题党哈哈哈']] },
    { m: 3420, by: 'live_1314520', title: '周末九点前的菜市场，才是最有烟火气的地方。',
      zan: ['chengyan_8', 'li_wang_lin', 'forEve_love', 'zhaofangling', 'tenderlip'], msg: [['li_wang_lin', '早起的鸟儿']] },
    { m: 4380, by: 'test_wx', title: '凌晨十二点的写字楼，终于把方案改完了。<br/>晚安，世界。', loc: '上海市 · 徐汇区',
      zan: ['wxid_556jkl4urff', 'jack_mik'], msg: [['wxid_556jkl4urff', '辛苦了，注意身体']] },
    { m: 4920, by: 'BoarCameliading_1', title: '又老一岁啦🎂 谢谢记得我生日的朋友们，爱你们～',
      zan: ['forEve_love', 'chengyan_8', 'ali_520', 'weini_dog', 'banjinbaliang', 'live_1314520', 'zhaofangling', 'tenderlip'],
      msg: [['forEve_love', '生日快乐！'], ['chengyan_8', '生日快乐，永远十八'], ['ali_520', '快乐快乐']] },
    { m: 5820, by: 'hjk454554545', title: '小区门口新开的早餐店，小笼包一绝，推荐。', loc: '安庆市 · 梧桐国际',
      zan: ['bngj_354564422', 'wxid_sdh1hjhjdfg'], msg: [] },
    { m: 7260, by: 'li_wang_lin', title: '家里两位主子最近格外黏人，天气一冷就想上床', img: [IMG.rose, IMG.cat],
      zan: ['ali_520', 'weini_dog', 'BoarCameliading_1'], msg: [['ali_520', '同款猫'], ['weini_dog', '想撸']] },
    { m: 8640, by: 'wanghui66', title: '谁懂啊，年底了活儿越来越多，假期越来越少。',
      zan: ['wxid_556jkl4urff', 'banjinbaliang', 'Boarding_1'], msg: [['banjinbaliang', '抱抱'], ['wxid_556jkl4urff', '都一样']] },
    { m: 10200, by: 'forEve_love', title: '路边看到的牌子，笑死，谁懂', img: [IMG.sign],
      zan: ['weini_dog', 'ali_520', 'tenderlip', 'chengyan_8', 'abcde_xyz', 'test_wx'], msg: [['weini_dog', '哈哈哈哈'], ['chengyan_8', '设计师出来挨打'], ['tenderlip', '禁止握草 😂']] },
    { m: 11520, by: 'abcde_xyz', title: '降温了，大家记得添衣。秋裤该穿就穿，别硬扛。',
      zan: ['zhaofangling', 'bngj_354564422', 'forEve_love', 'chengyan_8'], msg: [['zhaofangling', '早就穿上了'], ['bngj_354564422', '养生局']] },
    { m: 12900, by: 'zhaofangling', title: '周末带娃去天柱山，爬到一半娃说腿软，最后是我背下来的。', loc: '安徽 · 天柱山',
      zan: ['chengyan_8', 'li_wang_lin', 'live_1314520'], msg: [['chengyan_8', '哈哈，同款娃'], ['live_1314520', '锻炼身体']] },
    { m: 14400, by: 'Boarding_1', title: '新的一年，希望自己能多读书，少熬夜。立帖为证。',
      zan: ['jack_mik', 'wxid_556jkl4urff'], msg: [['jack_mik', '一起'], ['wxid_556jkl4urff', '熬夜党路过']] }
  ];

  function build(contacts, datas, now) {
    var by = {};
    (contacts || []).forEach(function (c) { if (c && c.wxid) by[c.wxid] = c; });
    var me = (datas || []).filter(function (d) { return d && d.isMyActive; })[0] || {};   // "我"的资料（原站用它判断某条动态我是否已赞）
    function person(wxid) { var c = by[wxid]; return c ? { name: c.name, uuid: c.uuid, wxid: c.wxid, img: c.avatar } : null; }
    var linkImg = '';
    (datas || []).some(function (d) { if (d && d.isLink && d.linkImg) { linkImg = d.linkImg; return true; } return false; });
    var out = [];
    PLAN.forEach(function (p) {
      var author = by[p.by]; if (!author) return;                       // 这个联系人已被用户删除：跳过
      var t = stamp(p.m, now);
      var item = {
        year: t.year, mon: t.mon, day: t.day, dateStr: t.dateStr,
        isShow: true, isLink: !!p.link, tip: false, isMyZan: false, isMyActive: false,
        avatar: author.avatar, name: author.name, wxid: author.wxid, uuid: uid(),
        title: p.title, img: p.img || [], zan: [], msg: [], location: p.loc || '', timeAgo: timeAgo(t.dateStr, now)
      };
      if (p.img && p.img.length === 1) item.imgScale = '50%';
      if (p.source) item.source = p.source;
      if (p.link) { item.linkTitle = p.linkTitle || ''; item.linkImg = linkImg; }
      (p.zan || []).forEach(function (w) { var q = person(w); if (q && q.uuid !== me.uuid) item.zan.push(q); });
      (p.msg || []).forEach(function (x) { var q = person(x[0]); if (q) item.msg.push({ uuid: uid(), name: q.name, img: q.img, title: x[1] }); });
      out.push(item);
    });
    return out;
  }

  // 打开原站的数据库。数据库还不存在时（原站尚未初始化）必须中止，不能由这里创建：
  // 否则原站再 open 同名库时不会触发 onupgradeneeded，建不出 keyval 表。
  function openDb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB);
      r.onupgradeneeded = function () { try { r.transaction.abort(); } catch (e) { /* ignore */ } };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error || new Error('db not ready')); };
      r.onblocked = function () { rej(new Error('blocked')); };
    });
  }
  function getRows(db, keys) { return new Promise(function (res, rej) { var tx = db.transaction(STORE, 'readonly'), out = {}; keys.forEach(function (k) { var q = tx.objectStore(STORE).get(k); q.onsuccess = function () { out[k] = q.result; }; }); tx.oncomplete = function () { res(out); }; tx.onerror = function () { rej(tx.error); }; }); }
  function putRows(db, rows) { return new Promise(function (res, rej) { var tx = db.transaction(STORE, 'readwrite'); rows.forEach(function (kv) { tx.objectStore(STORE).put(kv[1], kv[0]); }); tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); }; }); }

  // 返回 'wait'（原站还没初始化完）/ 'seeded'（已写入，需重载）/ 'done'（无需处理）
  function step() {
    var db;
    return openDb().then(function (d) {
      db = d;
      return getRows(db, [KEY, CONTACTS, FLAG]);
    }).then(function (rows) {
      var datas = rows[KEY], contacts = rows[CONTACTS], flag = rows[FLAG], now = Date.now();
      var flagOk = !!flag && flag.v === VERSION;
      var present = flagOk && Array.isArray(datas) && datas.some(function (d) { return d && flag.ids.indexOf(d.uuid) >= 0; });
      if (present) { try { sessionStorage.removeItem(RELOAD_KEY); } catch (e) { /* ignore */ } return 'done'; }
      if (flagOk && (now - flag.time > 30000 || flag.tries >= 2)) return 'done';   // 早已写入过（用户自己删掉了种子）：不再补
      if (!Array.isArray(datas) || !Array.isArray(contacts) || !contacts.length) return 'wait';
      var seeds = build(contacts, datas, now);
      if (!seeds.length) return 'done';
      // 按发布时间倒序插入（原站默认数据本来就是倒序）
      var pool = datas.map(function (d, i) { return { d: d, i: i, t: parseDate(d && d.dateStr) || 0, s: 0 }; })
        .concat(seeds.map(function (d, i) { return { d: d, i: i, t: parseDate(d.dateStr) || 0, s: 1 }; }));
      pool.sort(function (a, b) { return (b.t - a.t) || (a.s - b.s) || (a.i - b.i); });
      var arr = pool.map(function (x) { return x.d; });
      var newFlag = { v: VERSION, ids: seeds.map(function (d) { return d.uuid; }), tries: (flagOk && flag.tries || 0) + 1, time: now };
      return putRows(db, [[KEY, arr], [FLAG, newFlag]]).then(function () { return 'seeded'; });
    }).then(function (r) { if (db) db.close(); return r; }, function (e) { if (db) db.close(); throw e; });
  }

  var started = Date.now(), n = 0;
  var timer = setInterval(function () {
    n++;
    if (Date.now() - started < START_DELAY) return;
    step().then(function (r) {
      if (r === 'wait' && Date.now() - started < START_DELAY + MAX_WAIT) return;
      clearInterval(timer);
      if (r !== 'seeded') return;
      // 写入成功：重载一次让原站重新读取。sessionStorage 防止同一标签页里反复重载。
      var again = false;
      try { again = sessionStorage.getItem(RELOAD_KEY) === '1'; if (!again) sessionStorage.setItem(RELOAD_KEY, '1'); } catch (e) { /* ignore */ }
      if (!again) location.reload();
    }).catch(function () { if (Date.now() - started >= START_DELAY + MAX_WAIT) clearInterval(timer); });
  }, 100);
})();
