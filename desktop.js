/* itakeo-wx 镜像新增文件（补丁 R）：桌面浏览器兼容层 —— 不属于原站，原站 JS/CSS 一行未改。
 *
 * 原站是按手机触摸事件写的：列表项（朋友圈入口、聊天、联系人、发现页各项……）的跳转绑定的是 React onTouchEnd，
 * 桌面浏览器用鼠标点击没有任何反应，只有底部 4 个 Tab 能切换，看起来就像"界面里什么都没有"。
 *
 * 本脚本只在"有鼠标指针"的环境里工作；手机 / 平板等纯触屏设备上不改变任何行为：
 *   1) 鼠标 → 触摸：把 mousedown / mousemove / mouseup 转成并派发 touchstart / touchmove / touchend，
 *      事件序列与真机一致（touchend 未被 preventDefault 时，随后的原生 click 照常触发，等同真机的兼容 click；
 *      被阻止或发生了拖动时，click 被吞掉，也与真机一致）。
 *   2) 宽屏顶层打开时跳到手机壳 desktop.html（居中的 390×844 "手机"，页面内的 innerWidth 与真机相同，
 *      避免整屏拉伸、翻页动画距离错乱）。想看原站 1:1 的桌面渲染，在地址后加 ?noframe=1
 */
(function () {
  if (window.__wxDesktop) return;
  window.__wxDesktop = { mouseToTouch: false, framed: false };

  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var hasTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  var fineAny = mq('(any-pointer: fine)');      // 有鼠标 / 触控板
  var finePrimary = mq('(pointer: fine)');      // 主输入设备是鼠标（手机即使外接鼠标也仍是 coarse）
  var inFrame = false;
  try { inFrame = window.top !== window; } catch (e) { inFrame = true; }

  // 1) 宽屏 + 鼠标 + 顶层打开 → 进入手机壳（desktop.html 再用 iframe 载入本页，带 noframe 参数时跳过）
  if (!inFrame && !/[?&]noframe=1(?:&|$)/.test(location.search) && finePrimary && window.innerWidth >= 600) {
    window.__wxDesktop.framed = 'redirect';
    location.replace('./desktop.html' + location.hash);
    return;
  }
  if (hasTouch && !fineAny) return;             // 纯触屏设备：保持原站行为
  window.__wxDesktop.framed = inFrame ? 'iframe' : false;
  window.__wxDesktop.mouseToTouch = true;

  // 2) 鼠标 → 触摸
  var doc = document, id = 1, seq = null, suppressClickUntil = 0, lastRealTouchEnd = 0;
  var native = typeof window.TouchEvent === 'function' && typeof window.Touch === 'function';

  function isCompatMouse(e) {                   // 触屏点按后浏览器补发的鼠标事件（此时真触摸事件已经触发过，不能再来一遍）
    if (Date.now() - lastRealTouchEnd < 900) return true;
    return !!(e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents);
  }
  window.addEventListener('touchend', function (e) { if (!e.__wxSynthetic) lastRealTouchEnd = Date.now(); }, true);
  window.addEventListener('touchcancel', function (e) { if (!e.__wxSynthetic) lastRealTouchEnd = Date.now(); }, true);

  function mkTouch(target, src) {
    var p = { identifier: id, target: target, clientX: src.clientX, clientY: src.clientY, pageX: src.pageX, pageY: src.pageY,
      screenX: src.screenX, screenY: src.screenY, radiusX: 11.5, radiusY: 11.5, rotationAngle: 0, force: 1 };
    return native ? new window.Touch(p) : p;
  }
  function fire(target, type, touches, changed, src) {   // 同一次触摸的所有事件都派发在 touchstart 的目标上（与真实触摸一致）
    var ev;
    if (native) {
      ev = new window.TouchEvent(type, { bubbles: true, cancelable: true, composed: true, view: window, detail: 1,
        touches: touches, targetTouches: touches, changedTouches: changed });
    } else {                                    // 不支持 TouchEvent 构造函数的浏览器：普通 Event + 同名属性（React 只读这些属性）
      ev = new Event(type, { bubbles: true, cancelable: true, composed: true });
      ['touches', 'targetTouches', 'changedTouches'].forEach(function (k) { Object.defineProperty(ev, k, { value: k === 'changedTouches' ? changed : touches, enumerable: true }); });
      ['clientX', 'clientY', 'pageX', 'pageY', 'screenX', 'screenY'].forEach(function (k) { Object.defineProperty(ev, k, { value: src[k], enumerable: true }); });
    }
    ev.__wxSynthetic = true;
    target.dispatchEvent(ev);
    return ev;
  }
  function noSelect() {                         // 真机拖动时不会选中文字；桌面拖动（滑动返回等）同样禁用
    if (doc.getElementById('wx-mouse-style')) return;
    var st = doc.createElement('style');
    st.id = 'wx-mouse-style';
    st.textContent = 'html{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text}';
    (doc.head || doc.documentElement).appendChild(st);
  }

  window.addEventListener('mousedown', function (e) {
    if (e.button !== 0 || isCompatMouse(e)) return;
    suppressClickUntil = 0;
    seq = { target: e.target, x: e.clientX, y: e.clientY, moved: false, last: e };
    id = (id % 100000) + 1;
    noSelect();
    var t = mkTouch(seq.target, e);
    fire(seq.target, 'touchstart', [t], [t], e);
  }, true);

  window.addEventListener('mousemove', function (e) {
    if (!seq) return;
    if (Math.abs(e.clientX - seq.x) + Math.abs(e.clientY - seq.y) > 10) seq.moved = true;   // 真机：移动超过这点距离就不算"点按"
    if (Math.abs(e.clientX - seq.last.clientX) + Math.abs(e.clientY - seq.last.clientY) < 4) return;
    seq.last = e;
    var t = mkTouch(seq.target, e);
    fire(seq.target, 'touchmove', [t], [t], e);
  }, true);

  function end(src, type) {
    if (!seq) return;
    var s = seq; seq = null;
    src = src || s.last;
    var ev = fire(s.target, type, [], [mkTouch(s.target, src)], src);
    if (type === 'touchend' && (ev.defaultPrevented || s.moved)) suppressClickUntil = Date.now() + 700;   // 真机此时不会再触发 click
  }
  window.addEventListener('mouseup', function (e) { if (e.button === 0 && !isCompatMouse(e)) end(e, 'touchend'); }, true);
  window.addEventListener('blur', function () { end(null, 'touchcancel'); });

  window.addEventListener('click', function (e) {
    if (Date.now() >= suppressClickUntil) return;
    suppressClickUntil = 0;
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
})();
