const STORAGE_KEY = 'cses-contactbook-attendance-v4';
const OLD_KEYS = [];
const BOOK_FONT_SCALE_MIN = .75;
const BOOK_FONT_SCALE_MAX = 4;
const CALENDAR_URL = 'https://docs.google.com/spreadsheets/d/1ZM1uJnE8VpXP-l4fADQ1fBhnINAu_ogUOjLC_BYznQs/edit?gid=0#gid=0';
const AIR_DASHBOARD_URL = 'https://tyn-air.tydep.gov.tw/Dashboard/Dashboard.aspx?Id=4';
const SCHOOL_READINGS_REFRESH_MS = 10 * 60 * 1000;
const FIREBASE_CDN_VERSION = '10.12.5';
const firebaseConfig = window.CSES_FIREBASE_CONFIG || {};
const classConfig = window.CSES_CLASS_CONFIG || {};
const FONT_STACKS = {
  default:'"Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif',
  kai:'"BiauKai","DFKai-SB","標楷體","KaiTi","Noto Serif TC",serif',
  iansui:'"Bpmf Iansui","Noto Sans TC","Microsoft JhengHei",sans-serif',
  naikai:'"Naikai Font","Noto Sans TC","Microsoft JhengHei",sans-serif',
  qingsong:'"JasonHandwriting6p","Noto Sans TC","Microsoft JhengHei",sans-serif',
  maoken:'"Maoken Assorted Sans TC","Noto Sans TC","Microsoft JhengHei",sans-serif'
};
const BOOK_FIELDS = [['homework','今日功課']];
const ATTENDANCE_STATUS_LABELS = {ontime:'準時',late:'遲到',leave:'請假',absent:'未到'};
const PHONETIC_READINGS = window.CSES_PHONETIC_READINGS || {};
const PHONETIC_CANDIDATES = window.CSES_PHONETIC_CANDIDATES || {
  '了':['˙ㄌㄜ','ㄌㄧㄠˇ'],
  '便':['ㄅㄧㄢˋ','ㄆㄧㄢˊ'],
  '傳':['ㄔㄨㄢˊ','ㄓㄨㄢˋ'],
  '和':['ㄏㄜˊ','ㄏㄢˋ','ㄏㄜˋ','ㄏㄨㄛˋ','˙ㄏㄨㄛ','ㄏㄨˊ'],
  '好':['ㄏㄠˇ','ㄏㄠˋ'],
  '少':['ㄕㄠˇ','ㄕㄠˋ'],
  '教':['ㄐㄧㄠˋ','ㄐㄧㄠ'],
  '會':['ㄏㄨㄟˋ','ㄎㄨㄞˋ','ㄏㄨㄟˇ','ㄍㄨㄟˋ'],
  '樂':['ㄌㄜˋ','ㄩㄝˋ','ㄧㄠˋ'],
  '為':['ㄨㄟˊ','ㄨㄟˋ'],
  '的':['˙ㄉㄜ','ㄉㄧˊ','ㄉㄧˋ'],
  '種':['ㄓㄨㄥˇ','ㄓㄨㄥˋ'],
  '空':['ㄎㄨㄥ','ㄎㄨㄥˋ'],
  '著':['˙ㄓㄜ','ㄓㄨˋ','ㄓㄠ','ㄓㄠˊ','ㄓㄨㄛˊ'],
  '行':['ㄒㄧㄥˊ','ㄏㄤˊ','ㄒㄧㄥˋ','ㄏㄤˋ'],
  '都':['ㄉㄡ','ㄉㄨ'],
  '重':['ㄓㄨㄥˋ','ㄔㄨㄥˊ'],
  '長':['ㄔㄤˊ','ㄓㄤˇ','ㄓㄤˋ']
};
const defaultStudents = Array.from({length:30},(_,i)=>({seat:String(i+1).padStart(2,'0'),name:`${i+1}號`}));
const $ = id => document.getElementById(id);
const refs = {
  cloudModeLabel:$('cloudModeLabel'),cloudHint:$('cloudHint'),signInBtn:$('signInBtn'),shareAttendanceToggle:$('shareAttendanceToggle'),publishShareBtn:$('publishShareBtn'),copyShareBtn:$('copyShareBtn'),helpBtn:$('helpBtn'),signOutBtn:$('signOutBtn'),storageStatus:$('storageStatus'),
  shell:document.querySelector('.app-shell'),hero:document.querySelector('.hero-clock'),mainGrid:document.querySelector('.main-grid'),topResizeHandle:$('topResizeHandle'),morningResizeHandle:$('morningResizeHandle'),mainResizeHandle:$('mainResizeHandle'),
  clock:$('clock'),clockHours:$('clockHours'),clockMinutes:$('clockMinutes'),clockSeconds:$('clockSeconds'),dateFull:$('dateFull'),weekText:$('weekText'),schoolTempLink:$('schoolTempLink'),schoolAirLink:$('schoolAirLink'),lunarText:$('lunarText'),lateTime:$('lateTime'),lateHour:$('lateHour'),lateMinute:$('lateMinute'),timeStatus:$('timeStatus'),calendarBtn:$('calendarBtn'),swapPanelsBtn:$('swapPanelsBtn'),settingsBtn:$('settingsBtn'),fullscreenBtn:$('fullscreenBtn'),formatBtn:$('formatBtn'),morningFormatBtn:$('morningFormatBtn'),systemFontFamilySelect:$('systemFontFamilySelect'),formatPanel:$('formatPanel'),fontDownBtn:$('fontDownBtn'),fontUpBtn:$('fontUpBtn'),lineHeightDownBtn:$('lineHeightDownBtn'),lineHeightUpBtn:$('lineHeightUpBtn'),lineHeightLabel:$('lineHeightLabel'),phoneticModeSelect:$('phoneticModeSelect'),alignLeftBtn:$('alignLeftBtn'),alignCenterBtn:$('alignCenterBtn'),alignRightBtn:$('alignRightBtn'),fontScaleLabel:$('fontScaleLabel'),fontFamilySelect:$('fontFamilySelect'),
  dateControl:$('dateControl'),datePickerLabel:$('datePickerLabel'),datePicker:$('datePicker'),selectedDateLabel:$('selectedDateLabel'),editBtn:$('editBtn'),copyModeBtn:$('copyModeBtn'),writingModeBtn:$('writingModeBtn'),viewModeBtn:$('viewModeBtn'),bookDisplay:$('bookDisplay'),editor:$('editor'),
  copyFormatBtn:$('copyFormatBtn'),copyFitField:$('copyFitField'),copyAutoFitToggle:$('copyAutoFitToggle'),formatTitle:$('formatTitle'),fontSizeLegend:$('fontSizeLegend'),systemFontDownBtn:$('systemFontDownBtn'),systemFontUpBtn:$('systemFontUpBtn'),systemFontResetBtn:$('systemFontResetBtn'),systemFontScaleLabel:$('systemFontScaleLabel'),
  copyDatesPanel:$('copyDatesPanel'),copyDateOptions:$('copyDateOptions'),copyBooks:$('copyBooks'),
  homeworkCard:$('homeworkCard'),emptyBookMessage:$('emptyBookMessage'),
  homeworkView:$('homeworkView'),
  bookFieldToggles:$('bookFieldToggles'),bookToggle:$('bookToggle'),
  bookContentLayout:$('bookContentLayout'),countdownPane:$('countdownPane'),countdownToggle:$('countdownToggle'),countdownCard:$('countdownCard'),countdownView:$('countdownView'),countdownRows:$('countdownRows'),addCountdownBtn:$('addCountdownBtn'),
  homeworkInput:$('homeworkInput'),saveBookBtn:$('saveBookBtn'),markPhoneticBtn:$('markPhoneticBtn'),autosaveHint:$('autosaveHint'),
  morningPanel:document.querySelector('.morning-panel'),morningDateLabel:$('morningDateLabel'),morningEditBtn:$('morningEditBtn'),morningDisplay:$('morningDisplay'),morningCard:$('morningCard'),morningView:$('morningView'),emptyMorningMessage:$('emptyMorningMessage'),morningEditor:$('morningEditor'),morningInput:$('morningInput'),morningMarkPhoneticBtn:$('morningMarkPhoneticBtn'),saveMorningBtn:$('saveMorningBtn'),morningAutosaveHint:$('morningAutosaveHint'),
  arrivedCount:$('arrivedCount'),absentCount:$('absentCount'),lateCount:$('lateCount'),leaveCount:$('leaveCount'),studentGrid:$('studentGrid'),namesBtn:$('namesBtn'),attendanceFeedback:$('attendanceFeedback'),attendanceFeedbackMessage:$('attendanceFeedbackMessage'),attendanceFeedbackClose:$('attendanceFeedbackClose'),
  statsBtn:$('statsBtn'),lotteryBtn:$('lotteryBtn'),groupingBtn:$('groupingBtn'),allOnTimeBtn:$('allOnTimeBtn'),resetBtn:$('resetBtn'),lastSaved:$('lastSaved'),
  studentDialog:$('studentDialog'),studentTitle:$('studentTitle'),studentDetail:$('studentDetail'),markOnTimeBtn:$('markOnTimeBtn'),markLateBtn:$('markLateBtn'),markLeaveBtn:$('markLeaveBtn'),markAbsentBtn:$('markAbsentBtn'),
  studentCheckinDate:$('studentCheckinDate'),studentCheckin:$('studentCheckin'),studentCheckinStatus:$('studentCheckinStatus'),studentCheckinTime:$('studentCheckinTime'),
  namesDialog:$('namesDialog'),namesInput:$('namesInput'),saveNamesBtn:$('saveNamesBtn'),resetNamesBtn:$('resetNamesBtn'),infoDialog:$('infoDialog'),infoTitle:$('infoTitle'),infoContent:$('infoContent'),phoneticDialog:$('phoneticDialog'),phoneticChar:$('phoneticChar'),phoneticChoices:$('phoneticChoices'),phoneticInput:$('phoneticInput'),savePhoneticBtn:$('savePhoneticBtn'),clearPhoneticBtn:$('clearPhoneticBtn'),settingsDialog:$('settingsDialog'),classNameInput:$('classNameInput'),showAttendanceToggle:$('showAttendanceToggle'),showMorningToggle:$('showMorningToggle'),wakeLockStatus:$('wakeLockStatus'),clearAllAttendanceBtn:$('clearAllAttendanceBtn')
};
let state = loadState();
let selectedDate = dateKey(new Date());
let editMode = false;
let copyMode = false;
let formatContext = 'book';
const copyDates = new Set();
let morningEditMode = false;
let lastCountdownDay = '';
let countdownIndex=0,countdownTimer=null,countdownSignature='';
const COUNTDOWN_ROTATION_MS=10000;
let countdownEditorPage=0;
const phraseSegmenter=typeof Intl.Segmenter==='function' ? new Intl.Segmenter('zh-Hant',{granularity:'grapheme'}) : null;
let countdownDrag=null,countdownDraft=null;
const countdownComposing=new Set();
let selectedSeat = null;
let selectedPhoneticTarget = null;
let selectedPhoneticVariant = 0;
let lastPhoneticSelection = null;
let isApplyingRemoteState = false;
let cloudSaveTimer = null;
let attendanceEditRevision = 0;
const pendingAttendanceEdits = [];
const attendanceWrites = new Map();
let screenWakeLock = null;
let wakeLockWanted = false;
let wakeLockStatus = 'idle';
let wakeLockRetryTimer = null;
let lastInsertTextarea = null;
let attendanceFeedbackSnapshot = null;
let attendanceFeedbackTimer = null;
let attendanceFeedbackObjectURL = null;
const attendanceFeedbackGifCache = new Map();
const cloud = {
  configured:isFirebaseConfigured(),
  parentShareId:new URLSearchParams(location.search).get('share') || '',
  user:null,
  auth:null,
  db:null,
  provider:null,
  api:null,
  unsubscribe:null,
  parentShareLoaded:false,
  parentAttendanceDate:''
};

function dateKey(d){ const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${day}`; }
function todayKey(){ return dateKey(new Date()); }
function compactDate(key){const d=new Date(key+'T00:00:00');return `${d.getMonth()+1}/${d.getDate()}（${'日一二三四五六'[d.getDay()]}）`;}
function syncCompactDate(){refs.datePickerLabel.textContent=compactDate(selectedDate);refs.dateControl.title=displayDate(selectedDate);}
function displayDate(key){ const d = new Date(key+'T00:00:00'); const w='日一二三四五六'[d.getDay()]; return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}（${w}）`; }
function nowTime(){ return new Date().toLocaleTimeString('zh-TW',{hour12:false}); }
function isFirebaseConfigured(){ return ['apiKey','authDomain','projectId','appId'].every(k=>String(firebaseConfig[k]||'').trim()); }
function getClassId(){ return String(classConfig.classId || 'default').replace(/[^\w-]/g,'') || 'default'; }
function getClassLabel(){ return String(state.settings?.className || '').trim() || '班級'; }
function getClassName(){ return `${getClassLabel()}聯絡簿`; }
function classLabelFromTitle(title){ return String(title || '').replace(/聯絡簿系統?$/,'').replace(/聯絡簿$/,'').trim(); }
function getShareId(){ return String(classConfig.shareId || `${cloud.user?.uid || 'teacher'}-${getClassId()}`).replace(/[^\w-]/g,''); }
function normalizePhoneticMode(settings={}){
  if(settings.phoneticMode===true || settings.phoneticMode==='precise') return 'font';
  if(['none','font','zhuyin'].includes(settings.phoneticMode)) return settings.phoneticMode;
  if(['iansui','bopomofo'].includes(settings.fontFamily)) return 'font';
  return 'none';
}
function normalizeFontFamily(settings={}){
  const key=settings.fontFamily || 'default';
  if(key==='chenyu') return 'qingsong';
  return ['default','kai','naikai','qingsong','maoken'].includes(key) ? key : 'default';
}
function normalizeSystemFontFamily(settings={}){
  // Preserve a previously chosen title font; system text now has its own setting.
  return normalizeFontFamily({fontFamily:settings.systemFontFamily ?? settings.titleFontFamily});
}
function normalizeScale(value,fallback,min,max){
  return Number.isFinite(value) ? Math.max(min,Math.min(max,value)) : fallback;
}
function normalizeTextAlignByMode(settings={}){
  const alignments=settings.textAlignByMode;
  if(alignments){
    return Object.fromEntries(['horizontal','vertical'].flatMap(mode=>
      ['left','center','right'].includes(alignments[mode]) ? [[mode,alignments[mode]]] : []
    ));
  }
  // Older versions stored center even when the teacher never picked an alignment.
  const mode=settings.writingMode==='vertical'?'vertical':'horizontal';
  return ['left','right'].includes(settings.textAlign) ? {[mode]:settings.textAlign} : {};
}
function getTextAlign(settings){
  return settings.textAlignByMode[settings.writingMode] || (settings.writingMode==='vertical'?'center':'left');
}
function normalizeCopyFormat(format={},fallback={}){
  const source={...fallback,...format};
  return {
    writingMode:source.writingMode==='vertical'?'vertical':'horizontal',
    fontScale:normalizeScale(source.fontScale,1,.75,2.2),
    lineHeightScale:normalizeScale(source.lineHeightScale,1,.9,2.2),
    fontFamily:normalizeFontFamily(source),
    phoneticMode:normalizePhoneticMode(source),
    textAlignByMode:normalizeTextAlignByMode(format),
    autoFit:format.autoFit!==false,
    fontSize:normalizeScale(format.fontSize,64,12,160)
  };
}
function normalizeState(s={}){
  return {
    students:Array.isArray(s.students) && s.students.length ? s.students : defaultStudents,
    books:s.books || {},
    bookFields:s.bookFields || {},
    bookPhonetics:s.bookPhonetics || {},
    morningNotes:s.morningNotes || {},
    attendance:s.attendance || {},
    settings:{
      lateTime:s.settings?.lateTime || '07:50',
      writingMode:s.settings?.writingMode==='vertical'?'vertical':'horizontal',
      fontScale:normalizeScale(s.settings?.fontScale,1,BOOK_FONT_SCALE_MIN,BOOK_FONT_SCALE_MAX),
      lineHeightScale:s.settings?.lineHeightScale || 1,
      fontFamily:normalizeFontFamily(s.settings || {}),
      systemFontFamily:normalizeSystemFontFamily(s.settings || {}),
      systemFontScale:normalizeScale(s.settings?.systemFontScale,1,.8,1.6),
      copyFormat:normalizeCopyFormat(s.settings?.copyFormat || {},s.settings || {}),
      phoneticMode:normalizePhoneticMode(s.settings || {}),
      textAlignByMode:normalizeTextAlignByMode(s.settings),
      className:s.settings?.className || '',
      showContact:s.settings?.showContact !== false,
      showAttendance:s.settings?.showAttendance !== false,
      showMorning:s.settings?.showMorning === true,
      showCountdown:s.settings?.showCountdown === true,
      countdowns:window.CSES_COUNTDOWN.normalizeEvents(s.settings?.countdowns),
      quickPhrases:Array.isArray(s.settings?.quickPhrases) ? s.settings.quickPhrases.filter(x=>String(x||'').trim()).map(x=>String(x).trim()).slice(0,24) : [],
      bookQuickPhrases:Array.isArray(s.settings?.bookQuickPhrases) ? s.settings.bookQuickPhrases.filter(x=>String(x||'').trim()).map(x=>String(x).trim()).slice(0,24) : (Array.isArray(s.settings?.quickPhrases) ? s.settings.quickPhrases.filter(x=>String(x||'').trim()).map(x=>String(x).trim()).slice(0,24) : []),
      morningQuickPhrases:Array.isArray(s.settings?.morningQuickPhrases) ? s.settings.morningQuickPhrases.filter(x=>String(x||'').trim()).map(x=>String(x).trim()).slice(0,24) : [],
      layout:s.settings?.layout || {}
    }
  };
}
function loadState(){
  let raw=localStorage.getItem(STORAGE_KEY);
  if(!raw){ for(const k of OLD_KEYS){ if(localStorage.getItem(k)){ raw=localStorage.getItem(k); break; } } }
  if(raw){ try{ return normalizeState(JSON.parse(raw)); }catch(e){} }
  return normalizeState();
}
function save(){
  localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  if(refs.lastSaved) refs.lastSaved.textContent='最後儲存：'+nowTime();
  setStorageStatus(cloud.user ? '已儲存本機，準備同步' : '已自動儲存於本機',cloud.user ? 'saving' : 'local');
  if(!isApplyingRemoteState) queueCloudSave();
}
function setStorageStatus(message,status='local'){
  if(!refs.storageStatus) return;
  refs.storageStatus.textContent=message;
  refs.storageStatus.dataset.status=status;
}
function defaultBookFields(){ return Object.fromEntries(BOOK_FIELDS.map(([key])=>[key,key==='homework'])); }
function ensureDay(key){
  if(!state.attendance[key]) state.attendance[key]={};
  if(!state.books[key]) state.books[key]={homework:'',reminder:'',test:'',note:'',teacher:''};
  if(!state.morningNotes) state.morningNotes={};
  if(!state.morningNotes[key]) state.morningNotes[key]='';
  if(!state.bookFields) state.bookFields={};
  if(!state.bookFields[key]) state.bookFields[key]=defaultBookFields();
  if(!state.bookPhonetics) state.bookPhonetics={};
  if(!state.bookPhonetics[key]) state.bookPhonetics[key]={};
}
function getEnabledBookFields(key=selectedDate){
  const stored={...defaultBookFields(),...state.bookFields?.[key]};
  const book=!!cloud.parentShareId || (typeof stored.book==='boolean'?stored.book:BOOK_FIELDS.some(([field])=>stored[field]));
  return {reminder:false,test:false,note:false,teacher:false,...Object.fromEntries(BOOK_FIELDS.map(([field])=>[field,book])),book,countdown:state.settings.showCountdown};
}
const panelToggles=[
  [$('showContactToggle'),'showContact'],
  [refs.showMorningToggle,'showMorning'],
  [refs.showAttendanceToggle,'showAttendance']
];
function syncPanelToggles(){
  panelToggles.forEach(([toggle,key])=>{toggle.checked=state.settings[key];});
}
function init(){
  refs.datePicker.value=selectedDate; refs.lateTime.value=state.settings.lateTime; refs.fontFamilySelect.value=state.settings.fontFamily||'default'; refs.phoneticModeSelect.value=state.settings.phoneticMode||'none'; refs.classNameInput.value=state.settings.className||'';
  syncPanelToggles();
  ensureDay(selectedDate);
  applyLayout();
  updateLateTimeDisplay();
  wireEvents(); installLayoutResizers(); installResponsiveSizing(); tick(); setInterval(tick,1000);
  if(cloud.parentShareId) renderParentShareLoading();
  else renderAll();
  installScreenWakeLock();
  initSchoolReadings();
  initCloud();
}
function updateLateTimeDisplay(){
  const value=refs.lateTime.value||state.settings.lateTime||'07:50';
  const [h='07',m='50']=value.split(':');
  if(refs.lateHour) refs.lateHour.textContent=h;
  if(refs.lateMinute) refs.lateMinute.textContent=m;
}
function clamp(n,min,max){ return Math.max(min,Math.min(max,n)); }
function getLayout(){ if(!state.settings.layout) state.settings.layout={}; return state.settings.layout; }
function applyPanelVisibility(){
  const teacherMode=!cloud.parentShareId;
  const contact=state.settings.showContact || copyMode;
  const {showMorning:morning,showAttendance:attendance}=state.settings;
  document.body.classList.toggle('contact-hidden',teacherMode && !contact);
  document.body.classList.toggle('morning-visible',teacherMode && morning);
  document.body.classList.toggle('attendance-hidden',teacherMode && !attendance);
  if(!teacherMode || !attendance || copyMode) dismissAttendanceFeedback();
  document.body.classList.toggle('panels-single',teacherMode && Number(contact)+Number(morning)+Number(attendance)<=1);
  refs.swapPanelsBtn.disabled=teacherMode && (!attendance || !(contact || morning));
  refs.swapPanelsBtn.title=refs.swapPanelsBtn.disabled
    ? '開啟簽到區，以及聯絡簿或晨光時間後，即可左右對調'
    : '左右對調目前顯示的窗格';
  const showMorningFormat=teacherMode && !contact && morning;
  refs.morningFormatBtn.hidden=!showMorningFormat;
  refs.morningFormatBtn.parentElement.classList.toggle('has-format',showMorningFormat);
  if(!teacherMode || !morning) morningEditMode=false;
  if(teacherMode && !contact) editMode=false;

  // Keep the shared date control available when its usual panel is hidden.
  const dateField=$('settingsDateField');
  const showDateInSettings=teacherMode && !contact && (morning || attendance);
  dateField.hidden=!showDateInSettings;
  if(showDateInSettings && refs.dateControl.parentElement!==dateField) dateField.append(refs.dateControl);
  if(!showDateInSettings && refs.dateControl.parentElement===dateField) refs.editBtn.before(refs.dateControl);
}
function applyLayout(){
  const layout=getLayout();
  applyPanelVisibility();
  if(!layout.topHeight) layout.topHeight=172;
  if(!layout.leftRatio) layout.leftRatio=.5;
  if(!layout.morningRatio) layout.morningRatio=.5;
  const maxTopHeight=clamp(Math.round(window.innerHeight*.28),112,300);
  layout.topHeight=clamp(layout.topHeight,112,maxTopHeight);
  refs.shell.style.setProperty('--top-height',layout.topHeight+'px');
  refs.mainGrid.classList.toggle('panels-swapped',!!layout.swapped);
  if(refs.swapPanelsBtn) refs.swapPanelsBtn.querySelector('span').textContent=layout.swapped?'恢復左右':'左右對調';
  updateMainLayoutWidth();
  updateResponsiveSizing();
}
function updateMainLayoutWidth(){
  const layout=getLayout();
  if(!refs.mainGrid) return;
  const width=refs.mainGrid.clientWidth||0;
  const handle=refs.mainResizeHandle?.offsetWidth||10;
  const gap=Number(getComputedStyle(refs.mainGrid).columnGap.replace('px',''))||0;
  const available=Math.max(0,width-handle-gap*2);
  const left=clamp(Math.round(available*(layout.leftRatio||.5)),Math.min(360,available*.7),Math.max(360,available-320));
  refs.shell.style.setProperty('--left-width',left+'px');
  const groupRatio=clamp(layout.leftRatio||.66,.28,.82);
  const contactRatio=clamp(layout.morningRatio||.5,.28,.72);
  const attendanceHidden=document.body.classList.contains('attendance-hidden');
  const morningVisible=document.body.classList.contains('morning-visible');
  const activeGroupRatio=attendanceHidden && morningVisible ? 1 : groupRatio;
  refs.shell.style.setProperty('--contact-track',(activeGroupRatio*contactRatio).toFixed(3)+'fr');
  refs.shell.style.setProperty('--morning-track',(activeGroupRatio*(1-contactRatio)).toFixed(3)+'fr');
  refs.shell.style.setProperty('--attendance-track',(1-groupRatio).toFixed(3)+'fr');
}
function updateResponsiveSizing(){
  if(!refs.shell) return;
  updateScreenFitLayout();
  const topHeight=getLayout().topHeight||172;
  const contactPanel=refs.homeworkCard?.closest('.panel');
  const attendancePanel=refs.studentGrid?.closest('.panel');
  const viewportScale=clamp(Math.min(window.innerWidth/1280,window.innerHeight/760),.68,1.08);
  const heroScale=clamp(topHeight/172,.78,1.45);
  const panelScale=panel=>{
    if(!panel) return 1;
    const widthScale=panel.clientWidth/720;
    const heightScale=panel.clientHeight/620;
    return clamp(Math.min(widthScale,heightScale,viewportScale),.62,1.12);
  };
  refs.shell.style.setProperty('--viewport-scale',viewportScale.toFixed(3));
  refs.shell.style.setProperty('--hero-scale',heroScale.toFixed(3));
  fitHeaderText();
  fitTopButtonLabels();
  updateMorningToolbar();
  updateContactToolbar();
  fitScreenControls();
  const clockBox=refs.clock?.closest('.clock-block');
  if(clockBox){
    const boxWidth=Math.max(1,clockBox.clientWidth-12);
    const boxHeight=Math.max(1,clockBox.clientHeight-12);
    const clockSize=clamp(Math.min(boxWidth/4.58,boxHeight*.95),document.body.classList.contains('screen-fit')?16:56,220);
    refs.shell.style.setProperty('--clock-font-size',clockSize.toFixed(1)+'px');
  }
  contactPanel?.style.setProperty('--panel-scale',panelScale(contactPanel).toFixed(3));
  attendancePanel?.style.setProperty('--panel-scale',panelScale(attendancePanel).toFixed(3));
  updateAttendanceTileSizing();
  fitBookTextSoon();
}
function updateScreenFitLayout(){
  const enabled=!cloud.parentShareId&&!copyMode&&state.settings.showAttendance!==false
    &&window.innerWidth>=640&&window.innerWidth>window.innerHeight;
  document.body.classList.toggle('screen-fit',enabled);
  if(!enabled) return;
  document.body.classList.remove('attendance-scroll');
  const scale=normalizeScale(state.settings.systemFontScale,1,.8,1.6);
  const height=window.innerHeight;
  refs.shell.style.setProperty('--screen-header-height',Math.min((getLayout().topHeight||172)*Math.max(1,scale),Math.max(52,height*(height<540?.16:.21)))+'px');
  refs.shell.style.setProperty('--screen-panel-font-scale',Math.min(scale,clamp(height/480,.7,1.6)));
  refs.shell.style.setProperty('--screen-header-font-scale',Math.min(scale,clamp(height/500,.8,1.6)));
}
function updateMorningToolbar(){
  const head=refs.morningPanel?.querySelector('.panel-head');
  if(!head) return;
  head.classList.remove('morning-toolbar-wrapped');
  if(copyMode||cloud.parentShareId||!head.clientWidth) return;
  const title=head.querySelector('h1'),actions=head.querySelector('.head-actions');
  title.style.removeProperty('font-size');
  const range=document.createRange();range.selectNodeContents(title);
  head.classList.toggle('morning-toolbar-wrapped',range.getBoundingClientRect().width+actions.getBoundingClientRect().width+12>head.clientWidth);
}
function updateContactToolbar(){
  const head=refs.homeworkCard?.closest('.contact-panel')?.querySelector('.panel-head');
  if(!head) return;
  head.classList.remove('toolbar-wrapped');
  if(copyMode||cloud.parentShareId||!head.clientWidth) return;
  const title=head.querySelector('h1');
  title.style.removeProperty('font-size');
  const range=document.createRange();
  range.selectNodeContents(title);
  // Decide from the full preferred heading size, before fitting any text.
  head.classList.toggle('toolbar-wrapped',range.getBoundingClientRect().width+4>title.clientWidth);
}
function fitScreenControls(){
  const elements=document.querySelectorAll('.panel h1,.attendance-head #namesBtn,.bottom-actions button,#storageStatus,#lastSaved,.atmosphere-shortcut');
  elements.forEach(element=>{
    element.style.removeProperty('font-size');
    const contactHeading=element.tagName==='H1'&&element.closest('.contact-panel')&&!copyMode&&!cloud.parentShareId;
    if((!document.body.classList.contains('screen-fit')&&!contactHeading)||!element.clientWidth||!element.clientHeight) return;
    const style=getComputedStyle(element),number=value=>parseFloat(value)||0;
    const width=element.clientWidth-number(style.paddingLeft)-number(style.paddingRight)-2;
    const height=element.clientHeight-number(style.paddingTop)-number(style.paddingBottom)-2;
    const range=document.createRange();
    range.selectNodeContents(element);
    let low=1,high=parseFloat(style.fontSize)||16,best=low;
    for(let i=0;i<10;i++){
      const size=(low+high)/2;
      element.style.setProperty('font-size',size+'px','important');
      const rect=range.getBoundingClientRect();
      if(rect.width<=width&&(element.tagName==='H1'||rect.height<=height)){best=size;low=size;}else high=size;
    }
    element.style.setProperty('font-size',(Math.floor(best*10)/10)+'px','important');
  });
}
function updateAttendanceTileSizing(){
  if(!refs.studentGrid) return;
  const scale=normalizeScale(state.settings.systemFontScale,1,.8,1.6);
  document.querySelectorAll('.summary-card').forEach(card=>{
    fitAttendanceTextPair(card,card.querySelector('strong'),card.querySelector('span'),28*scale,20*scale);
  });
  const gridRect=refs.studentGrid.getBoundingClientRect();
  const count=Math.max(1,state.students?.length || 30);
  const columns=window.innerWidth<1050 ? Math.min(6,Math.max(3,Math.ceil(Math.sqrt(count)))) : 6;
  const rows=Math.ceil(count/columns);
  const gap=Number(getComputedStyle(refs.studentGrid).gap.replace('px',''))||8;
  const tileWidth=(gridRect.width-gap*(columns-1))/columns;
  const tileHeight=(gridRect.height-gap*(rows-1))/rows;
  const seatSize=clamp(Math.floor(Math.min(tileWidth*.42,tileHeight*.48)),16,42);
  refs.studentGrid.style.setProperty('--student-columns',columns);
  refs.studentGrid.style.setProperty('--student-rows',rows);
  refs.studentGrid.style.setProperty('--student-seat-size',seatSize+'px');
  updateAttendanceScrollLayout(rows,gap);
  refs.studentGrid.querySelectorAll('.student-btn').forEach(button=>{
    const width=button.clientWidth,height=button.clientHeight;
    if(!width||!height) return;
    const seat=clamp(Math.min(width*.55,height*.57),16,64)*scale;
    const name=clamp(Math.min(height*.28,width*.25),12,28)*scale;
    fitAttendanceTextPair(button,button.querySelector('.seat'),button.querySelector('.name'),seat,name);
  });
}
function fitHeaderText(){
  if(cloud.parentShareId) return;
  [refs.lunarText,refs.dateFull].forEach(element=>{
    if(!element?.clientWidth) return;
    element.style.removeProperty('font-size');
    const desired=parseFloat(getComputedStyle(element).fontSize)||20;
    const range=document.createRange();
    range.selectNodeContents(element);
    const textWidth=range.getBoundingClientRect().width;
    const ratio=Math.min(1,Math.max(1,element.clientWidth-2)/Math.max(1,textWidth));
    element.style.setProperty('font-size',(Math.floor(desired*ratio*10)/10)+'px','important');
  });
  if(document.body.classList.contains('screen-fit')){
    const block=refs.lunarText.closest('.date-block');
    const readings=block.querySelector('.school-readings');
    const gap=parseFloat(getComputedStyle(block).rowGap)||0;
    const available=Math.max(1,block.clientHeight-(readings?.getBoundingClientRect().height||0)-gap*2-2);
    const texts=[refs.lunarText,refs.dateFull];
    const total=texts.reduce((sum,element)=>sum+element.getBoundingClientRect().height,0);
    const ratio=Math.min(1,available/Math.max(1,total));
    texts.forEach(element=>element.style.setProperty('font-size',(Math.floor(parseFloat(getComputedStyle(element).fontSize)*ratio*10)/10)+'px','important'));
  }
}
function fitTopButtonLabels(){
  document.querySelectorAll('.top-buttons .icon-btn').forEach(button=>{
    const label=button.querySelector('span');
    if(!label||!button.clientWidth||!button.clientHeight) return;
    label.style.removeProperty('font-size');
    const style=getComputedStyle(button);
    const number=value=>parseFloat(value)||0;
    const width=button.clientWidth-number(style.paddingLeft)-number(style.paddingRight);
    const height=button.clientHeight-number(style.paddingTop)-number(style.paddingBottom);
    const iconSize=Math.max(16,Math.min(36,width*.5,height*.38));
    button.style.setProperty('--top-icon-size',iconSize+'px');
    const available=height-iconSize-number(style.rowGap)-2;
    let low=1,high=parseFloat(getComputedStyle(label).fontSize)||18,best=low;
    for(let i=0;i<12;i++){
      const size=(low+high)/2;
      label.style.setProperty('font-size',size+'px','important');
      if(label.getBoundingClientRect().height<=available&&label.scrollWidth<=label.clientWidth+1){best=size;low=size;}
      else high=size;
    }
    label.style.setProperty('font-size',(Math.floor(best*10)/10)+'px','important');
  });
}
function updateAttendanceScrollLayout(rows,gap){
  const panel=refs.studentGrid.closest('.attendance-panel');
  if(document.body.classList.contains('screen-fit')||window.innerWidth<=1050||copyMode||!panel?.clientWidth){
    document.body.classList.remove('attendance-scroll');
    return;
  }
  const number=value=>parseFloat(value)||0;
  const outerHeight=element=>{
    const style=getComputedStyle(element);
    return element.getBoundingClientRect().height+number(style.marginTop)+number(style.marginBottom);
  };
  const panelStyle=getComputedStyle(panel),shellStyle=getComputedStyle(refs.shell);
  const children=[...panel.children].filter(child=>child!==refs.studentGrid&&child!==refs.attendanceFeedback&&getComputedStyle(child).display!=='none');
  const gridStyle=getComputedStyle(refs.studentGrid);
  const gridHeight=rows*48+Math.max(0,rows-1)*gap+number(gridStyle.paddingTop)+number(gridStyle.paddingBottom);
  const minHeight=Math.ceil(gridHeight+children.reduce((sum,child)=>sum+outerHeight(child),0)
    +number(panelStyle.paddingTop)+number(panelStyle.paddingBottom)+number(panelStyle.borderTopWidth)+number(panelStyle.borderBottomWidth)
    +children.length*number(panelStyle.rowGap));
  const footer=document.querySelector('.footer-bar');
  const pageHeight=refs.mainGrid.getBoundingClientRect().top+window.scrollY+minHeight
    +(footer?outerHeight(footer):0)+number(shellStyle.rowGap)+number(shellStyle.paddingBottom);
  refs.shell.style.setProperty('--attendance-min-height',minHeight+'px');
  document.body.classList.toggle('attendance-scroll',pageHeight>window.innerHeight+2);
}
function fitAttendanceTextPair(container,first,second,firstSize,secondSize,secondInset=0){
  if(!first||!container.clientWidth||!container.clientHeight) return;
  const style=getComputedStyle(container);
  const number=value=>parseFloat(value)||0;
  const showSecond=second&&second.textContent.trim()&&getComputedStyle(second).display!=='none';
  const horizontal=style.flexDirection==='row'||style.flexDirection==='row-reverse';
  const gap=showSecond?number(horizontal?style.columnGap:style.rowGap):0;
  const width=Math.max(1,container.clientWidth-number(style.paddingLeft)-number(style.paddingRight)-4);
  const height=Math.max(1,container.clientHeight-number(style.paddingTop)-number(style.paddingBottom)-(horizontal?0:gap)-4);
  const setSize=(element,size)=>element.style.fontSize=Math.max(1,Math.floor(size*10)/10)+'px';
  setSize(first,firstSize);
  if(showSecond) setSize(second,secondSize);
  const firstRect=first.getBoundingClientRect();
  const secondRect=showSecond?second.getBoundingClientRect():{width:0,height:0};
  if(horizontal){
    const ratio=Math.min(1,Math.max(1,width-gap)/Math.max(1,firstRect.width+secondRect.width),height/Math.max(1,firstRect.height,secondRect.height));
    setSize(first,firstSize*ratio);
    if(showSecond) setSize(second,secondSize*ratio);
    return;
  }
  const heightRatio=Math.min(1,height/Math.max(1,firstRect.height+secondRect.height));
  setSize(first,firstSize*Math.min(heightRatio,width/Math.max(1,firstRect.width)));
  const secondWidth=width-Math.min(secondInset,width*.3);
  if(showSecond) setSize(second,secondSize*Math.min(heightRatio,secondWidth/Math.max(1,secondRect.width)));
}
function installLayoutResizers(){
  const drag=(handle,onMove)=>{
    if(!handle) return;
    handle.addEventListener('pointerdown',e=>{
      e.preventDefault();
      handle.setPointerCapture?.(e.pointerId);
      document.body.classList.add('resizing-layout');
      const move=ev=>{ onMove(ev); applyLayout(); };
      const up=()=>{
        document.removeEventListener('pointermove',move);
        document.removeEventListener('pointerup',up);
        document.body.classList.remove('resizing-layout');
        save();
      };
      document.addEventListener('pointermove',move);
      document.addEventListener('pointerup',up,{once:true});
    });
  };
  drag(refs.topResizeHandle,e=>{
    const rect=refs.shell.getBoundingClientRect();
    getLayout().topHeight=clamp(e.clientY-rect.top,132,Math.min(300,window.innerHeight*.34));
  });
  drag(refs.morningResizeHandle,e=>{
    const rect=refs.mainGrid.getBoundingClientRect();
    const handle=refs.morningResizeHandle.offsetWidth||10;
    const layout=getLayout();
    const mainCenter=refs.mainResizeHandle && refs.mainResizeHandle.offsetParent!==null
      ? refs.mainResizeHandle.getBoundingClientRect().left+refs.mainResizeHandle.offsetWidth/2
      : rect.right;
    if(layout.swapped && refs.mainResizeHandle?.offsetParent!==null){
      const available=Math.max(1,rect.right-mainCenter-handle);
      layout.morningRatio=clamp((rect.right-e.clientX-handle/2)/available,.28,.72);
      return;
    }
    const available=Math.max(1,mainCenter-rect.left-handle);
    layout.morningRatio=clamp((e.clientX-rect.left-handle/2)/available,.28,.72);
  });
  drag(refs.mainResizeHandle,e=>{
    const rect=refs.mainGrid.getBoundingClientRect();
    const handle=refs.mainResizeHandle.offsetWidth||10;
    const ratio=clamp((e.clientX-rect.left-handle/2)/Math.max(1,rect.width-handle),.32,.68);
    getLayout().leftRatio=ratio;
  });
  window.addEventListener('resize',()=>{ applyLayout(); fitBookTextSoon(); });
  window.addEventListener('noise-monitor-mode',()=>requestAnimationFrame(fitScreenControls));
  document.addEventListener('fullscreenchange',()=>setTimeout(()=>{ applyLayout(); fitBookTextSoon(); },80));
  const refitFonts=()=>updateResponsiveSizing();
  document.fonts?.ready.then(refitFonts);
  document.fonts?.addEventListener('loadingdone',refitFonts);
}
function installResponsiveSizing(){
  if(!window.ResizeObserver) return;
  const observer=new ResizeObserver(()=>updateResponsiveSizing());
  [refs.hero,refs.mainGrid,refs.homeworkCard?.closest('.panel'),refs.studentGrid?.closest('.panel'),refs.studentGrid].filter(Boolean).forEach(el=>observer.observe(el));
}
function wakeLockMessage(status=wakeLockStatus){
  const messages={
    idle:'螢幕喚醒準備中',
    active:'螢幕保持喚醒中',
    hidden:'分頁在背景，已暫停螢幕喚醒',
    unsupported:'此瀏覽器不支援螢幕喚醒',
    failed:'螢幕喚醒失敗，請確認瀏覽器與 Windows 電源設定',
    disabled:'家長分享頁不啟用螢幕喚醒'
  };
  return messages[status] || messages.idle;
}
function updateWakeLockUi(status=wakeLockStatus){
  wakeLockStatus=status;
  const message=wakeLockMessage(status);
  if(refs.wakeLockStatus){
    const shortLabels={active:'防休眠開啟',idle:'防休眠準備中',hidden:'防休眠暫停',unsupported:'防休眠不支援',failed:'防休眠失敗',disabled:'防休眠關閉'};
    refs.wakeLockStatus.textContent=shortLabels[status] || shortLabels.idle;
    refs.wakeLockStatus.title=message;
    refs.wakeLockStatus.dataset.status=status;
  }
  if(refs.fullscreenBtn){
    refs.fullscreenBtn.title=message;
    refs.fullscreenBtn.dataset.wakeStatus=status;
  }
}
function shouldKeepScreenAwake(){
  return wakeLockWanted && !cloud.parentShareId && document.visibilityState==='visible';
}
async function releaseScreenWakeLock(status=document.visibilityState==='visible'?'idle':'hidden'){
  const wakeLock=screenWakeLock;
  screenWakeLock=null;
  if(wakeLock){
    try{ await wakeLock.release(); }
    catch(err){ console.warn('Unable to release screen wake lock.',err); }
  }
  updateWakeLockUi(status);
}
function scheduleWakeLockRetry(){
  clearTimeout(wakeLockRetryTimer);
  wakeLockRetryTimer=setTimeout(()=>syncScreenWakeLock(),1200);
}
async function requestScreenWakeLock(){
  if(!shouldKeepScreenAwake()){
    await releaseScreenWakeLock(cloud.parentShareId?'disabled':'hidden');
    return;
  }
  if(!('wakeLock' in navigator)){
    updateWakeLockUi('unsupported');
    return;
  }
  try{
    const wakeLock=await navigator.wakeLock.request('screen');
    if(!shouldKeepScreenAwake()){
      await wakeLock.release();
      return;
    }
    if(screenWakeLock && screenWakeLock!==wakeLock) await releaseScreenWakeLock('idle');
    screenWakeLock=wakeLock;
    updateWakeLockUi('active');
    wakeLock.addEventListener('release',()=>{
      if(screenWakeLock===wakeLock){
        screenWakeLock=null;
        updateWakeLockUi(document.visibilityState==='visible'?'idle':'hidden');
        if(shouldKeepScreenAwake()) scheduleWakeLockRetry();
      }
    });
  }catch(err){
    console.warn('Unable to request screen wake lock.',err);
    updateWakeLockUi('failed');
  }
}
async function syncScreenWakeLock(){
  if(shouldKeepScreenAwake()) await requestScreenWakeLock();
  else await releaseScreenWakeLock(cloud.parentShareId?'disabled':'hidden');
}
function installScreenWakeLock(){
  wakeLockWanted=!cloud.parentShareId;
  updateWakeLockUi(wakeLockWanted?'idle':'disabled');
  if(!wakeLockWanted) return;
  syncScreenWakeLock();
  document.addEventListener('visibilitychange',syncScreenWakeLock);
  const retryAfterGesture=()=>{
    if(wakeLockStatus==='failed' || wakeLockStatus==='idle') syncScreenWakeLock();
  };
  document.addEventListener('pointerdown',retryAfterGesture);
  document.addEventListener('keydown',retryAfterGesture);
}
function setSchoolTemperature(value){
  if(!refs.schoolTempLink) return;
  refs.schoolTempLink.href=AIR_DASHBOARD_URL;
  refs.schoolTempLink.classList.remove('temp-hot','temp-cool','temp-unknown');
  const rawValue=String(value ?? '').trim();
  const temperature=rawValue ? Number(rawValue) : NaN;
  if(Number.isFinite(temperature)){
    const label=Number.isInteger(temperature) ? String(temperature) : temperature.toFixed(1);
    refs.schoolTempLink.textContent=`氣溫 ${label}°C`;
    refs.schoolTempLink.classList.add(temperature>=28 ? 'temp-hot' : 'temp-cool');
    refs.schoolTempLink.title='點擊查看中山國小氣溫來源';
    return;
  }
  refs.schoolTempLink.textContent='氣溫暫無資料';
  refs.schoolTempLink.classList.add('temp-unknown');
  refs.schoolTempLink.title='點擊查看中山國小氣溫來源';
}
function getTemperatureProxyUrl(){
  return String(classConfig.temperatureProxyUrl || window.CSES_TEMP_PROXY_URL || '').trim();
}
function parseProxyTemperature(payload){
  const rawValue=String(payload?.temperature ?? '').trim();
  if(!/^-?\d+(?:\.\d+)?$/.test(rawValue)) return null;
  const value=Number(rawValue);
  return Number.isFinite(value) && value>0 && value<=60 ? value : null;
}
const AIR_LEVEL_LABELS = ['暫無資料', '良好', '普通', '偏差', '不良', '很差', '危害'];
function setSchoolAirQuality(reading){
  const link=refs.schoolAirLink;
  if(!link) return;
  const level=reading?.level;
  const valid=Number.isInteger(level) && level>=1 && level<=6
    && Number.isFinite(reading?.pm25) && reading.pm25>=0;
  link.dataset.level=String(valid ? level : 0);
  link.textContent=`空氣品質 · ${AIR_LEVEL_LABELS[valid ? level : 0]}`;
  link.title=valid
    ? `中山國小 PM₂.₅ ${reading.pm25} μg/m³${reading.observedAt ? ' · '+reading.observedAt : ''}`
    : '點擊查看中山國小空氣品質';
}
async function fetchSchoolReadings(){
  const proxyUrl=getTemperatureProxyUrl();
  let payload=null;
  if(proxyUrl){
    try{
      const response=await fetch(proxyUrl,{cache:'no-store'});
      if(response.ok) payload=await response.json();
    }catch(err){}
  }
  setSchoolTemperature(parseProxyTemperature(payload));
  setSchoolAirQuality(payload?.airQuality);
}
function initSchoolReadings(){
  if(cloud.parentShareId) return;
  setSchoolTemperature(null);
  setSchoolAirQuality(null);
  fetchSchoolReadings();
  setInterval(fetchSchoolReadings,SCHOOL_READINGS_REFRESH_MS);
}
function tick(){
  const n=new Date();
  const currentDateKey=dateKey(n);
  if(lastCountdownDay!==currentDateKey){
    const changed=!!lastCountdownDay;
    lastCountdownDay=currentDateKey;
    if(changed) refs.shareAttendanceToggle.checked=false;
    if(changed&&state.settings.showCountdown&&(!cloud.parentShareId||cloud.parentShareLoaded)) renderBook();
  }
  const hh=String(n.getHours()).padStart(2,'0'), mm=String(n.getMinutes()).padStart(2,'0'), ss=String(n.getSeconds()).padStart(2,'0');
  refs.clock.setAttribute('aria-label',`${hh}:${mm}:${ss}`);
  refs.clockHours.textContent=hh; refs.clockMinutes.textContent=mm; refs.clockSeconds.textContent=ss;
  const dateLabel=`${n.getMonth()+1}月${n.getDate()}日星期${'日一二三四五六'[n.getDay()]}`;
  if(refs.dateFull.textContent!==dateLabel){refs.dateFull.textContent=dateLabel;fitHeaderText();}
  if(refs.weekText) refs.weekText.textContent=`星期${'日一二三四五六'[n.getDay()]}`;
  if(cloud.parentShareId && cloud.parentShareLoaded && selectedDate!==currentDateKey){
    selectedDate=currentDateKey;
    ensureDay(selectedDate);
    refs.datePicker.value=selectedDate;
    renderAll();
  }
  if(copyMode && refs.copyDateOptions.dataset.startDate!==currentDateKey){
    renderCopyDateOptions();
    renderCopyBooks();
  }
  if(!cloud.parentShareId || cloud.parentShareLoaded) refs.lunarText.textContent=getClassName();
  const hm=`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
  const timeStatus=hm<=state.settings.lateTime ? '準時時段' : '遲到時段';
  if(refs.timeStatus.textContent!==timeStatus) refs.timeStatus.textContent=timeStatus;
}
function wireEvents(){
  refs.fullscreenBtn.onclick=()=>{ if(!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); };
  refs.copyModeBtn.onclick=()=>setCopyMode(!copyMode);
  refs.copyDateOptions.onchange=event=>{
    const checkbox=event.target;
    if(!checkbox.matches('input[type="checkbox"]')) return;
    if(checkbox.checked) copyDates.add(checkbox.value);
    else copyDates.delete(checkbox.value);
    renderCopyBooks();
  };
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && copyMode && !document.querySelector('dialog[open]')){
      event.preventDefault();
      setCopyMode(false);
    }
  });
  // Browsers may consume Esc themselves when leaving browser fullscreen.
  document.addEventListener('fullscreenchange',()=>{
    if(copyMode && !document.fullscreenElement) setCopyMode(false);
  });
  refs.datePicker.addEventListener('click',()=>{try{refs.datePicker.showPicker?.();}catch{}});
  refs.datePicker.onchange=()=>{
    const nextDate=refs.datePicker.value;
    if(!nextDate){
      refs.datePicker.value=selectedDate;
      return;
    }
    selectedDate=nextDate;
    lastPhoneticSelection=null;
    lastInsertTextarea=null;
    renderAll();
    save();
  };
  refs.calendarBtn.onclick=()=>window.open(CALENDAR_URL,'_blank','noopener');
  refs.lateTime.onchange=()=>{ state.settings.lateTime=refs.lateTime.value; updateLateTimeDisplay(); renderAttendance(); save(); };
  refs.swapPanelsBtn.onclick=()=>{ const layout=getLayout(); layout.swapped=!layout.swapped; applyLayout(); save(); };
  refs.fontDownBtn.onclick=()=>changeFontScale(-0.1);
  refs.fontUpBtn.onclick=()=>changeFontScale(0.1);
  refs.lineHeightDownBtn.onclick=()=>changeLineHeight(-0.1);
  refs.lineHeightUpBtn.onclick=()=>changeLineHeight(0.1);
  refs.phoneticModeSelect.onchange=()=>setPhoneticMode(refs.phoneticModeSelect.value);
  refs.alignLeftBtn.onclick=()=>setBookAlign('left');
  refs.alignCenterBtn.onclick=()=>setBookAlign('center');
  refs.alignRightBtn.onclick=()=>setBookAlign('right');
  refs.fontFamilySelect.onchange=()=>{
    const settings=getFormatSettings();
    settings.fontFamily=refs.fontFamilySelect.value;
    if(['naikai','qingsong','maoken'].includes(settings.fontFamily)&&normalizePhoneticMode(settings)==='font') settings.phoneticMode='none';
    updateFormatSettings();
  };
  refs.systemFontFamilySelect.onchange=()=>{state.settings.systemFontFamily=refs.systemFontFamilySelect.value;applySystemFont();updateResponsiveSizing();save();};
  refs.systemFontDownBtn.onclick=()=>changeSystemFontScale(-.1);
  refs.systemFontUpBtn.onclick=()=>changeSystemFontScale(.1);
  refs.systemFontResetBtn.onclick=()=>changeSystemFontScale(1-state.settings.systemFontScale);
  refs.formatBtn.onclick=refs.morningFormatBtn.onclick=()=>toggleFormatPanel('book');
  refs.copyFormatBtn.onclick=()=>toggleFormatPanel('copy');
  refs.copyAutoFitToggle.onchange=()=>{
    const settings=state.settings.copyFormat;
    if(!refs.copyAutoFitToggle.checked) settings.fontSize=clamp(Math.round(getCopyFontSize()),12,160);
    settings.autoFit=refs.copyAutoFitToggle.checked;
    updateFormatSettings();
  };
  refs.formatPanel.addEventListener('close',()=>{formatContext='book';syncFormatControls();syncFormatButtons();});

  refs.editBtn.onclick=()=>{ editMode=!editMode; renderBook(); };
  refs.saveBookBtn.onclick=saveBookAndPublishShare;
  refs.bookFieldToggles?.querySelectorAll('input[data-book-field]').forEach(toggle=>{
    toggle.addEventListener('change',()=>{
      ensureDay(selectedDate);
      if(toggle.dataset.bookField==='countdown'){
        state.settings.showCountdown=toggle.checked;
        if(toggle.checked&&!state.settings.countdowns.length) addCountdown(false);
      }else state.bookFields[selectedDate]={book:toggle.checked,...Object.fromEntries(BOOK_FIELDS.map(([field])=>[field,toggle.checked]))};
      renderBook();
      save();
    });
  });
  refs.addCountdownBtn.addEventListener('click',()=>addCountdown());
  refs.countdownRows.addEventListener('compositionstart',event=>{if(event.target.matches('[data-countdown-field="title"]')){countdownComposing.add(event.target);markCountdownDraft();clearTimeout(cloudSaveTimer);}});
  refs.countdownRows.addEventListener('compositionend',event=>{countdownComposing.delete(event.target);updateCountdownInput(event.target);});
  refs.countdownRows.addEventListener('input',event=>updateCountdownInput(event.target));
  refs.countdownRows.addEventListener('click',event=>{
    const button=event.target.closest('[data-remove-countdown]');if(!button)return;
    state.settings.countdowns=state.settings.countdowns.filter(item=>item.id!==button.dataset.removeCountdown);markCountdownDraft();renderBook();save();
  });
  refs.countdownRows.addEventListener('pointerdown',startCountdownDrag);
  refs.countdownRows.addEventListener('pointermove',moveCountdownDrag);
  refs.countdownRows.addEventListener('pointerup',()=>endCountdownDrag(true));
  refs.countdownRows.addEventListener('pointercancel',()=>endCountdownDrag());
  refs.countdownRows.addEventListener('lostpointercapture',()=>endCountdownDrag());
  refs.countdownRows.addEventListener('keydown',event=>{
    const handle=event.target.closest('[data-countdown-drag]');
    if(!handle||!['ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();const id=handle.closest('[data-countdown-id]').dataset.countdownId;
    commitCountdownOrder(window.CSES_COUNTDOWN.moveEvent(state.settings.countdowns,id,event.key==='ArrowUp'?-1:1),id);
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&countdownDrag){event.preventDefault();endCountdownDrag();}});
  const numberedInputs=[refs.homeworkInput,refs.morningInput];
  const watchNumberedInputs=new ResizeObserver(entries=>{
    for(const {target} of entries) syncEditorLineNumbers(target);
  });
  for(const input of numberedInputs){
    const numbers=input.parentElement.querySelector('.editor-line-number-track');
    input.addEventListener('scroll',()=>{numbers.style.transform=`translateY(${-input.scrollTop}px)`;});
    watchNumberedInputs.observe(input);
  }
  new ResizeObserver(fitCountdownText).observe(refs.countdownView);
  document.fonts?.addEventListener('loadingdone',()=>{
    numberedInputs.forEach(syncEditorLineNumbers);
    fitCountdownText();
  });
  contactBookInputEntries().forEach(([,textarea])=>{
    const remember=()=>capturePhoneticSelection(textarea);
    const rememberInsertTarget=()=>{ lastInsertTextarea=textarea; remember(); };
    textarea.addEventListener('input',()=>{writeBookFromInputs(); rememberInsertTarget(); save(); refs.autosaveHint.textContent='已自動儲存：'+nowTime();});
    ['focus','select','keyup','mouseup','pointerup'].forEach(type=>textarea.addEventListener(type,rememberInsertTarget));
  });
  document.querySelectorAll('[data-quick-phrase-form]').forEach(form=>form.addEventListener('submit',addQuickPhrase));
  refs.editor.querySelector('[data-editor-pager="countdowns"]').addEventListener('click',event=>{
    const button=event.target.closest('[data-page-step]');
    if(button){countdownEditorPage+=Number(button.dataset.pageStep);refreshCountdownPages();}
  });
  new ResizeObserver(refreshCountdownPages).observe(refs.editor.querySelector('.editor-columns'));
  refs.markPhoneticBtn.onmousedown=e=>e.preventDefault();
  refs.markPhoneticBtn.onclick=openPhoneticEditor;
  if(refs.morningMarkPhoneticBtn) refs.morningMarkPhoneticBtn.onmousedown=e=>e.preventDefault();
  refs.savePhoneticBtn.onclick=savePhoneticAnnotation;
  refs.clearPhoneticBtn.onclick=clearPhoneticAnnotation;
  refs.writingModeBtn.onclick=()=>setWritingMode('horizontal');
  refs.viewModeBtn.onclick=()=>setWritingMode('vertical');
  refs.namesBtn.onclick=openNames;
  refs.saveNamesBtn.onclick=saveNames;
  refs.resetNamesBtn.onclick=()=>{state.students=defaultStudents; refs.namesInput.value=studentsToText(); renderAttendance(); save();};
  refs.allOnTimeBtn.onclick=markAllOnTime;
  refs.attendanceFeedbackClose.onclick=dismissAttendanceFeedback;
  refs.resetBtn.onclick=()=>{
    if(!confirm(`確定重設 ${displayDate(selectedDate)} 的所有簽到紀錄？`)) return;
    state.attendance[selectedDate]={};
    trackAttendanceEdit({date:selectedDate,clearDay:true});
    renderAttendance();
    save();
  };
  const classroomData=()=>({students:state.students,attendance:state.attendance,selectedDate,today:todayKey()});
  refs.statsBtn.onclick=()=>window.CSES_CLASSROOM_TOOLS.open('stats',classroomData,{clearRecords:()=>clearAllAttendanceRecords({notify:false})});
  refs.lotteryBtn.onclick=()=>window.CSES_CLASSROOM_TOOLS.open('lottery',classroomData);
  refs.groupingBtn.onclick=()=>window.CSES_CLASSROOM_TOOLS.open('groups',classroomData);
  refs.settingsBtn.onclick=()=>refs.settingsDialog.showModal();
  refs.classNameInput.oninput=()=>{ state.settings.className=refs.classNameInput.value.trim(); refs.lunarText.textContent=getClassName(); updateResponsiveSizing(); save(); };
  panelToggles.forEach(([toggle,key])=>toggle.onchange=()=>{
    state.settings[key]=toggle.checked;
    applyLayout();
    renderAll();
    save();
  });
  if(refs.morningEditBtn) refs.morningEditBtn.onclick=()=>{ morningEditMode=!morningEditMode; renderMorning(); };
  if(refs.morningMarkPhoneticBtn) refs.morningMarkPhoneticBtn.onclick=openPhoneticEditor;
  if(refs.saveMorningBtn) refs.saveMorningBtn.onclick=()=>{ writeMorningFromInput(); morningEditMode=false; renderMorning(); save(); };
  if(refs.morningInput){
    const rememberMorning=()=>capturePhoneticSelection(refs.morningInput);
    const rememberMorningInsertTarget=()=>{ lastInsertTextarea=refs.morningInput; rememberMorning(); };
    refs.morningInput.addEventListener('input',()=>{ writeMorningFromInput(); rememberMorningInsertTarget(); save(); if(refs.morningAutosaveHint) refs.morningAutosaveHint.textContent='已自動儲存：'+nowTime(); });
    ['focus','select','keyup','mouseup','pointerup'].forEach(type=>refs.morningInput.addEventListener(type,rememberMorningInsertTarget));
  }
  refs.clearAllAttendanceBtn.onclick=clearAllAttendanceRecords;
  refs.signInBtn.onclick=signInTeacher;
  refs.signOutBtn.onclick=signOutTeacher;
  refs.publishShareBtn.onclick=publishParentShare;
  refs.copyShareBtn.onclick=copyParentShareLink;
  refs.helpBtn.onclick=showHelp;
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
  refs.markOnTimeBtn.onclick=()=>{markSeat(selectedSeat,'ontime'); refs.studentDialog.close();};
  refs.markLateBtn.onclick=()=>{markSeat(selectedSeat,'late'); refs.studentDialog.close();};
  refs.markLeaveBtn.onclick=()=>{markSeat(selectedSeat,'leave'); refs.studentDialog.close();};
  refs.markAbsentBtn.onclick=()=>{markSeat(selectedSeat,'absent'); refs.studentDialog.close();};
}
function quickPhraseKey(kind){
  return kind==='morning' ? 'morningQuickPhrases' : 'bookQuickPhrases';
}
function getQuickPhrases(kind){
  const key=quickPhraseKey(kind);
  return Array.isArray(state.settings[key]) ? state.settings[key] : [];
}
function setQuickPhrases(kind,phrases){
  state.settings[quickPhraseKey(kind)]=phrases.filter(x=>String(x||'').trim()).map(x=>String(x).trim()).slice(0,24);
}
function insertQuickPhrase(phrase,kind='book'){
  if(!phrase) return;
  const preferredInputs=kind==='morning' ? [refs.morningInput] : contactBookInputEntries().map(([,input])=>input);
  const inputs=preferredInputs.filter(input=>input && !input.closest('.hidden'));
  const target=inputs.includes(document.activeElement) ? document.activeElement : (inputs.includes(lastInsertTextarea) ? lastInsertTextarea : (kind==='morning' ? refs.morningInput : refs.homeworkInput));
  if(!target) return;
  const start=target.selectionStart ?? target.value.length;
  const end=target.selectionEnd ?? start;
  const before=target.value.slice(0,start);
  const after=target.value.slice(end);
  const prefix=before && !before.endsWith('\n') ? '\n' : '';
  const suffix=after && !after.startsWith('\n') ? '\n' : '';
  const inserted=prefix+phrase+suffix;
  target.setRangeText(inserted,start,end,'end');
  target.focus();
  lastInsertTextarea=target;
  if(target===refs.morningInput) writeMorningFromInput();
  else writeBookFromInputs();
  capturePhoneticSelection(target);
  save();
  const hint=target===refs.morningInput ? refs.morningAutosaveHint : refs.autosaveHint;
  if(hint) hint.textContent='已插入常用句並自動儲存：'+nowTime();
}
function markCountdownDraft(){countdownDraft=state.settings.countdowns.map(item=>({...item}));}
function updateCountdownInput(input){
  const row=input.closest('[data-countdown-id]'),field=input.dataset.countdownField;
  if(!row||!['title','date'].includes(field)) return;
  const item=state.settings.countdowns.find(item=>item.id===row.dataset.countdownId);
  if(!item) return;
  item[field]=input.value;markCountdownDraft();
  row.querySelector('output').textContent=window.CSES_COUNTDOWN.describe(item,todayKey())?.text||'';
  row.querySelector('[data-remove-countdown]').setAttribute('aria-label','刪除'+(item.title||'倒數日'));
  row.querySelector('[data-countdown-drag]').setAttribute('aria-label','拖曳排序'+(item.title||'倒數日'));
  renderCountdownCard();save();
}
function commitCountdownOrder(ordered,id){
  state.settings.countdowns=ordered;markCountdownDraft();
  countdownEditorPage=Math.floor(Math.max(0,ordered.findIndex(item=>item.id===id))/countdownPageSize());
  renderBook();save();
  requestAnimationFrame(()=>[...refs.countdownRows.children].find(row=>row.dataset.countdownId===id)?.querySelector('[data-countdown-drag]').focus({preventScroll:true}));
}
function endCountdownDrag(commit=false){
  const drag=countdownDrag;if(!drag) return;
  countdownDrag=null;clearTimeout(drag.pageTimer);drag.ghost.remove();
  refs.countdownRows.querySelectorAll('.countdown-editor-row').forEach(row=>{row.classList.remove('dragging','drop-before','drop-after');row.querySelector('[data-countdown-drag]')?.setAttribute('aria-grabbed','false');});
  document.body.classList.remove('countdown-sorting');
  if(refs.countdownRows.hasPointerCapture(drag.pointerId)) refs.countdownRows.releasePointerCapture(drag.pointerId);
  if(commit&&drag.targetId) commitCountdownOrder(window.CSES_COUNTDOWN.placeEvent(state.settings.countdowns,drag.id,drag.targetId,drag.after),drag.id);
}
function startCountdownDrag(event){
  const handle=event.target.closest('[data-countdown-drag]');
  if(!handle||event.button!==0||countdownComposing.size) return;
  event.preventDefault();
  const row=handle.closest('[data-countdown-id]'),item=state.settings.countdowns.find(item=>item.id===row.dataset.countdownId);
  const ghost=document.createElement('div');ghost.className='countdown-drag-preview';ghost.textContent=item?.title||'倒數日';ghost.setAttribute('aria-hidden','true');document.body.append(ghost);
  countdownDrag={id:row.dataset.countdownId,pointerId:event.pointerId,targetId:null,after:false,ghost,pageTimer:null,pageButton:null};
  row.classList.add('dragging');handle.setAttribute('aria-grabbed','true');document.body.classList.add('countdown-sorting');
  refs.countdownRows.setPointerCapture(event.pointerId);moveCountdownDrag(event);
}
function moveCountdownDrag(event){
  const drag=countdownDrag;if(!drag||event.pointerId!==drag.pointerId) return;
  event.preventDefault();drag.ghost.style.left=(event.clientX+12)+'px';drag.ghost.style.top=(event.clientY+10)+'px';
  const hit=document.elementFromPoint(event.clientX,event.clientY);
  const pageButton=hit?.closest('[data-editor-pager="countdowns"] [data-page-step]');
  if(pageButton!==drag.pageButton){
    clearTimeout(drag.pageTimer);drag.pageButton=pageButton;
    const turnPage=()=>{if(countdownDrag!==drag||!drag.pageButton||drag.pageButton.disabled)return;countdownEditorPage+=Number(drag.pageButton.dataset.pageStep);refreshCountdownPages();drag.pageTimer=setTimeout(turnPage,650);};
    if(pageButton&&!pageButton.disabled) drag.pageTimer=setTimeout(turnPage,500);
  }
  refs.countdownRows.querySelectorAll('.drop-before,.drop-after').forEach(row=>row.classList.remove('drop-before','drop-after'));
  const bounds=refs.countdownRows.getBoundingClientRect();drag.targetId=null;
  if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom) return;
  const candidates=[...refs.countdownRows.children].filter(row=>!row.hidden&&row.dataset.countdownId!==drag.id);
  if(!candidates.length)return;
  const target=candidates.find(row=>event.clientY<row.getBoundingClientRect().top+row.getBoundingClientRect().height/2)||candidates.at(-1);
  const rect=target.getBoundingClientRect();drag.targetId=target.dataset.countdownId;drag.after=event.clientY>=rect.top+rect.height/2;
  target.classList.add(drag.after?'drop-after':'drop-before');
}
function syncEditorLineNumbers(input){
  if(!input.clientWidth) return;
  const measure=input.parentElement.querySelector('.editor-line-measure');
  const numbers=input.parentElement.querySelector('.editor-line-number-track');
  const style=getComputedStyle(input),lineHeight=parseFloat(style.lineHeight)||23.2;
  for(const property of ['fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','wordSpacing','tabSize','wordBreak','overflowWrap']) measure.style[property]=style[property];
  measure.style.lineHeight=`${lineHeight}px`;
  measure.style.width=Math.max(1,input.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight))+'px';
  const lines=input.value.split('\n'),rows=lines.map(line=>{const row=document.createElement('div');row.textContent=line||'\u200b';row.style.minHeight=lineHeight+'px';return row;});
  measure.replaceChildren(...rows);
  let count=0;
  numbers.replaceChildren(...rows.map((row,index)=>{
    const item=document.createElement('span');
    const filled=!!lines[index].trim();
    if(filled) count++;
    const label=filled?count:(index===lines.length-1?count+1:'');
    item.textContent=label?label+'.':'';
    item.dataset.lineNumber=String(label);
    item.style.height=row.getBoundingClientRect().height+'px';
    return item;
  }));
  numbers.style.paddingTop=style.paddingTop;
  numbers.style.lineHeight=`${lineHeight}px`;
  numbers.style.transform=`translateY(${-input.scrollTop}px)`;
}
function showCountdownSlide(index){
  const slides=[...refs.countdownView.children];
  if(!slides.length)return;
  countdownIndex=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>{slide.hidden=i!==countdownIndex;});
  requestAnimationFrame(fitCountdownText);
}
function fitCountdownText(){
  const view=refs.countdownView,line=view.querySelector('.countdown-line:not([hidden])');
  if(!line||!view.clientWidth||!view.clientHeight||editMode||copyMode)return;
  const setSize=size=>view.style.setProperty('font-size',size+'px','important');
  const overflows=()=>{
    if(line.scrollWidth>line.clientWidth+1||line.scrollHeight>line.clientHeight+1)return true;
    const bounds=view.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(line);
    return [...range.getClientRects()].some(rect=>rect.left<bounds.left+2||rect.right>bounds.right-2||rect.top<bounds.top+2||rect.bottom>bounds.bottom-2);
  };
  // Fit this slide independently, keeping short messages at a readable maximum.
  const requested=Math.min(64,view.clientWidth,view.clientHeight);
  setSize(requested);if(!overflows())return;
  let low=1,high=requested,best=low;
  for(let i=0;i<12;i++){const size=(low+high)/2;setSize(size);if(overflows())high=size;else{best=size;low=size;}}
  setSize(best);
}

function countdownPageSize(){
  const height=refs.editor.querySelector('.editor-columns')?.clientHeight||400;
  return height<280?1:2;
}
function refreshCountdownPages(){
  const items=[...refs.countdownRows.children];
  const size=countdownPageSize(),pages=Math.max(1,Math.ceil(items.length/size));
  countdownEditorPage=clamp(countdownEditorPage,0,pages-1);
  items.forEach((item,index)=>{item.hidden=Math.floor(index/size)!==countdownEditorPage;});
  const pager=refs.editor.querySelector('[data-editor-pager="countdowns"]');
  pager.hidden=pages<=1;
  pager.querySelector('output').textContent=(countdownEditorPage+1)+' / '+pages;
  pager.querySelector('[data-page-step="-1"]').disabled=countdownEditorPage===0;
  pager.querySelector('[data-page-step="1"]').disabled=countdownEditorPage===pages-1;
}
function renderQuickPhrases(){
  const lists=document.querySelectorAll('[data-quick-phrase-list]');
  if(!lists.length) return;
  lists.forEach(list=>{
    const kind=list.dataset.quickPhraseList || 'book';
    const phrases=getQuickPhrases(kind);
    list.innerHTML='';
    if(!phrases.length){
      list.innerHTML='<div class="quick-phrase-empty">尚未新增常用句</div>';
      return;
    }
    phrases.forEach((phrase,index)=>{
      const item=document.createElement('span');
      item.className='quick-phrase-item';
      const insertBtn=document.createElement('button');
      insertBtn.type='button';
      insertBtn.className='quick-phrase-insert';
      const characters=phraseSegmenter ? Array.from(phraseSegmenter.segment(phrase),item=>item.segment) : [...phrase];
      insertBtn.textContent=characters.slice(0,4).join('');
      insertBtn.title=phrase;
      insertBtn.setAttribute('aria-label',phrase);
      insertBtn.onmousedown=e=>e.preventDefault();
      insertBtn.onclick=()=>insertQuickPhrase(phrase,kind);
      const deleteBtn=document.createElement('button');
      deleteBtn.type='button';
      deleteBtn.className='quick-phrase-delete';
      deleteBtn.setAttribute('aria-label','刪除常用句 '+phrase);
      deleteBtn.textContent='×';
      deleteBtn.onclick=()=>removeQuickPhrase(kind,index);
      item.append(insertBtn,deleteBtn);
      list.appendChild(item);
    });
  });
}
function addQuickPhrase(e){
  e.preventDefault();
  const input=e.currentTarget?.querySelector('input');
  const kind=e.currentTarget?.dataset.quickPhraseForm || 'book';
  const phrase=String(input?.value || '').trim();
  if(!phrase) return;
  const phrases=getQuickPhrases(kind);
  if(!phrases.includes(phrase)) phrases.push(phrase);
  setQuickPhrases(kind,phrases);
  input.value='';
  renderQuickPhrases();
  save();
}
function removeQuickPhrase(kind,index){
  const phrases=getQuickPhrases(kind);
  setQuickPhrases(kind,phrases.filter((_,i)=>i!==index));
  renderQuickPhrases();
  save();
}
function getFormatSettings(){ return formatContext==='copy' ? state.settings.copyFormat : state.settings; }
function getCopyFontSize(){
  const text=refs.copyBooks.querySelector('.book-text');
  return text ? parseFloat(getComputedStyle(text).fontSize)||state.settings.copyFormat.fontSize : state.settings.copyFormat.fontSize;
}
function syncFormatButtons(){
  [refs.formatBtn,refs.morningFormatBtn,refs.copyFormatBtn].forEach(button=>{
    const active=refs.formatPanel.open && (button===refs.copyFormatBtn ? formatContext==='copy' : formatContext==='book');
    button.classList.toggle('active',active);
    button.setAttribute('aria-expanded',String(active));
  });
}
function syncFormatControls(){
  const settings=getFormatSettings(),isCopy=formatContext==='copy';
  const vertical=settings.writingMode==='vertical';
  const textAlign=getTextAlign(settings);
  refs.formatPanel.dataset.writingMode=vertical?'vertical':'horizontal';
  refs.formatTitle.textContent=isCopy?'抄寫格式':'文字格式';
  refs.fontSizeLegend.textContent=isCopy?'抄寫字級':'文字大小';
  refs.copyFitField.hidden=!isCopy;
  refs.copyAutoFitToggle.checked=state.settings.copyFormat.autoFit;
  const size=isCopy?(settings.autoFit?getCopyFontSize():settings.fontSize):settings.fontScale;
  refs.fontScaleLabel.textContent=isCopy?Math.round(size)+' px':Math.round(size*100)+'%';
  refs.fontDownBtn.disabled=isCopy?!settings.autoFit&&size<=12:size<=BOOK_FONT_SCALE_MIN;
  refs.fontUpBtn.disabled=isCopy?!settings.autoFit&&size>=160:size>=BOOK_FONT_SCALE_MAX;
  refs.lineHeightLabel.textContent=Math.round(settings.lineHeightScale*100)+'%';
  refs.lineHeightDownBtn.disabled=settings.lineHeightScale<=.9;
  refs.lineHeightUpBtn.disabled=settings.lineHeightScale>=2.2;
  refs.fontFamilySelect.value=normalizeFontFamily(settings);
  refs.phoneticModeSelect.value=normalizePhoneticMode(settings);
  [[refs.writingModeBtn,'horizontal'],[refs.viewModeBtn,'vertical']].forEach(([button,mode])=>{
    button.classList.toggle('active',settings.writingMode===mode);
    button.setAttribute('aria-pressed',String(settings.writingMode===mode));
  });
  [[refs.alignLeftBtn,'left'],[refs.alignCenterBtn,'center'],[refs.alignRightBtn,'right']].forEach(([button,align])=>{
    const label={left:'置左',center:'置中',right:'置右'}[align];
    button.querySelector('span').textContent=label;
    button.setAttribute('aria-label',label);
    button.classList.toggle('active',textAlign===align);
    button.setAttribute('aria-pressed',String(textAlign===align));
  });
}
function toggleFormatPanel(context='book'){
  if(refs.formatPanel.open && formatContext===context){refs.formatPanel.close();return;}
  if(refs.formatPanel.open) refs.formatPanel.close();
  formatContext=context;
  syncFormatControls();
  refs.formatPanel.showModal();
  syncFormatButtons();
}
function updateFormatSettings(){
  applyFormatSettings();
  renderBook();
  renderMorning();
  syncFormatControls();
  save();
}
function changeFontScale(delta){
  const settings=getFormatSettings();
  if(formatContext==='copy'){
    settings.fontSize=clamp(Math.round((settings.autoFit?getCopyFontSize():settings.fontSize)+Math.sign(delta)*4),12,160);
    settings.autoFit=false;
  }else settings.fontScale=clamp(Number((settings.fontScale+delta).toFixed(2)),BOOK_FONT_SCALE_MIN,BOOK_FONT_SCALE_MAX);
  updateFormatSettings();
}
function changeLineHeight(delta){const settings=getFormatSettings();settings.lineHeightScale=clamp(Number((settings.lineHeightScale+delta).toFixed(2)),.9,2.2);updateFormatSettings();}
function setPhoneticMode(mode){getFormatSettings().phoneticMode=['none','font','zhuyin'].includes(mode)?mode:'none';updateFormatSettings();}
function setWritingMode(mode){getFormatSettings().writingMode=mode;updateFormatSettings();}
function changeSystemFontScale(delta){
  state.settings.systemFontScale=clamp(Number((state.settings.systemFontScale+delta).toFixed(2)),.8,1.6);
  applySystemFont();
  updateResponsiveSizing();
  save();
}
function applyFontScale(){ applyFormatSettings(); }
function applySystemFont(){
  const key=normalizeSystemFontFamily(state.settings);
  state.settings.systemFontFamily=key;
  document.documentElement.style.setProperty('--system-font-family',FONT_STACKS[key]);
  document.body.dataset.systemFontFamily=key;
  refs.systemFontFamilySelect.value=key;
  const scale=normalizeScale(state.settings.systemFontScale,1,.8,1.6);
  document.documentElement.style.setProperty('--system-font-scale',scale);
  refs.systemFontScaleLabel.textContent=Math.round(scale*100)+'%';
  refs.systemFontDownBtn.disabled=scale<=.8;
  refs.systemFontUpBtn.disabled=scale>=1.6;
}
function applyFormatSettings(){
  const scale=state.settings.fontScale||1;
  const lineHeightScale=state.settings.lineHeightScale||1;
  const mode=normalizePhoneticMode(state.settings);
  state.settings.phoneticMode=mode;
  const fontKey=normalizeFontFamily(state.settings);
  state.settings.fontFamily=fontKey;
  const effectiveFontKey=mode==='font' ? 'iansui' : fontKey;
  const family=FONT_STACKS[effectiveFontKey]||FONT_STACKS.default;
  refs.bookDisplay.dataset.fontFamily=effectiveFontKey;
  if(refs.morningDisplay) refs.morningDisplay.dataset.fontFamily=effectiveFontKey;
  refs.bookDisplay.dataset.phoneticMode=mode;
  if(refs.morningDisplay) refs.morningDisplay.dataset.phoneticMode=mode;
  refs.bookDisplay.style.setProperty('--book-font-scale',scale);
  refs.morningDisplay?.style.setProperty('--book-font-scale',scale);
  refs.bookDisplay.style.setProperty('--book-line-height-scale',lineHeightScale);
  refs.morningDisplay?.style.setProperty('--book-line-height-scale',lineHeightScale);
  refs.bookDisplay.style.setProperty('--book-font-family',family);
  refs.morningDisplay?.style.setProperty('--book-font-family',family);
  for(const editor of [refs.editor,refs.morningEditor].filter(Boolean)){
    editor.dataset.fontFamily='default';editor.dataset.phoneticMode='none';
    editor.style.setProperty('--book-font-family',FONT_STACKS.default);
    editor.style.setProperty('--book-font-scale',1);
    editor.style.setProperty('--book-line-height-scale',1);
  }
  applySystemFont();
  syncFormatControls();
}
function setBookAlign(align){
  const settings=getFormatSettings();
  settings.textAlignByMode[settings.writingMode]=align;
  updateFormatSettings();
}
function applyBookAlign(){
  const align=getTextAlign(state.settings);
  refs.bookDisplay.dataset.align=align;
  if(refs.morningDisplay) refs.morningDisplay.dataset.align=align;
}

function getCopyBookEntries(key){
  const fields=getEnabledBookFields(key);
  const book=state.books[key];
  const entries=[];
  for(const [field] of BOOK_FIELDS){
    if(!fields[field]) continue;
    const lines=getBookLineEntries(book?.[field]);
    if(lines.length) entries.push({field,lines});
  }
  return entries;
}
function getCopyDateKeys(){
  const start=new Date(todayKey()+'T12:00:00');
  return Array.from({length:5},(_,offset)=>{
    const date=new Date(start);
    date.setDate(start.getDate()+offset);
    return dateKey(date);
  });
}
function renderCopyDateOptions(){
  const keys=getCopyDateKeys();
  refs.copyDateOptions.dataset.startDate=keys[0];
  const focusedDate=refs.copyDateOptions.contains(document.activeElement) ? document.activeElement.value : null;
  const options=keys.map(key=>{
    const label=document.createElement('label');
    label.className='copy-date-option';
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';
    checkbox.value=key;
    checkbox.checked=copyDates.has(key);
    label.append(checkbox,displayDate(key));
    return label;
  });
  refs.copyDateOptions.replaceChildren(...options);
  if(focusedDate) [...refs.copyDateOptions.querySelectorAll('input')].find(input=>input.value===focusedDate)?.focus({preventScroll:true});
}
function renderCopyBooks(){
  const format=state.settings.copyFormat;
  const allowedDates=new Set(getCopyDateKeys());
  for(const key of copyDates) if(!allowedDates.has(key)) copyDates.delete(key);
  const keys=[...copyDates].sort();
  refs.copyBooks.dataset.dayCount=keys.length;
  refs.copyBooks.dataset.writingMode=format.writingMode;
  refs.copyBooks.dataset.autoFit=String(format.autoFit);
  refs.copyBooks.style.setProperty('--copy-font-size',format.fontSize+'px');
  if(keys.length===0){
    const empty=document.createElement('p');
    empty.className='copy-books-empty';
    empty.textContent='請勾選上方的抄寫日期。';
    refs.copyBooks.replaceChildren(empty);
    return;
  }
  const days=keys.map(key=>{
    const day=document.createElement('section');
    day.className='copy-day';
    const heading=document.createElement('h2');
    heading.className='copy-day-title';
    heading.textContent=displayDate(key);
    day.append(heading);
    const entries=getCopyBookEntries(key);
    if(!entries.length){
      const empty=document.createElement('p');
      empty.className='copy-books-empty';
      empty.textContent='這天尚未填寫聯絡簿';
      day.append(empty);
      return day;
    }
    // Reuse the cards, with the copying area's independently saved format.
    const book=refs.bookDisplay.cloneNode(false);
    book.removeAttribute('id');
    book.classList.remove('hidden');
    book.classList.add('copy-book-display');
    book.classList.toggle('vertical-mode',format.writingMode==='vertical');
    book.classList.toggle('horizontal-mode',format.writingMode!=='vertical');
    const fontKey=format.phoneticMode==='font'?'iansui':format.fontFamily;
    book.dataset.fontFamily=fontKey;
    book.dataset.phoneticMode=format.phoneticMode;
    book.dataset.align=getTextAlign(format);
    book.style.setProperty('--book-font-family',FONT_STACKS[fontKey]||FONT_STACKS.default);
    book.style.setProperty('--book-font-scale',format.fontScale);
    book.style.setProperty('--book-line-height-scale',format.lineHeightScale);
    book.dataset.visibleCount=entries.length;
    let lineNumber=1;
    for(const {field,lines} of entries){
      const card=refs[field+'Card'].cloneNode(true);
      card.removeAttribute('id');
      card.removeAttribute('style');
      card.style.setProperty('--card-weight',lines.length);
      card.dataset.lineCount=lines.length;
      const cardTitle=card.querySelector('h2');
      if(field==='homework') cardTitle.remove();
      const text=card.querySelector('.book-text');
      text.removeAttribute('id');
      text.innerHTML=formatBookText(lines,lineNumber,field,key,format);
      lineNumber+=lines.length;
      book.append(card);
    }
    day.append(book);
    return day;
  });
  refs.copyBooks.replaceChildren(...days);
  fitBookTextSoon();
}
function setCopyMode(enabled){
  if(refs.formatPanel.open) refs.formatPanel.close();
  copyMode=enabled;
  copyDates.clear();
  if(copyMode){
    state.settings.copyFormat.autoFit=true;
    const dates=getCopyDateKeys();
    copyDates.add(dates.includes(selectedDate) ? selectedDate : dates[0]);
    editMode=false;
  }
  document.body.classList.toggle('copy-mode',copyMode);
  refs.copyDatesPanel.classList.toggle('hidden',!copyMode);
  refs.copyBooks.classList.toggle('hidden',!copyMode);
  refs.copyFormatBtn.hidden=!copyMode;
  $('contactTitle').textContent=copyMode ? '聯絡簿抄寫' : '聯絡簿';
  refs.copyModeBtn.setAttribute('aria-pressed',String(copyMode));
  refs.copyModeBtn.setAttribute('aria-label',copyMode?'返回':'抄寫');
  refs.copyModeBtn.querySelector('span').textContent=copyMode ? '返回' : '抄寫';
  refs.copyModeBtn.title=copyMode ? '返回完整畫面（Esc）' : '抄寫模式：放大聯絡簿（Esc 返回）';
  applyLayout();
  if(!copyMode){
    refs.copyDateOptions.replaceChildren();
    refs.copyBooks.replaceChildren();
  }
  renderBook();
  refs.copyBooks.scrollTop=0;
  refs.copyModeBtn.focus({preventScroll:true});
}
function renderAll(){ syncCompactDate(); refs.selectedDateLabel.textContent=displayDate(selectedDate); if(refs.morningDateLabel) refs.morningDateLabel.textContent=compactDate(selectedDate); applyFontScale(); applyBookAlign(); renderBook(); renderMorning(); renderAttendance(); }
function renderParentShareLoading(){
  document.body.classList.add('parent-share-mode');
  refs.selectedDateLabel.textContent='正在讀取...';
  refs.lunarText.textContent='正在讀取老師分享的聯絡簿';
  refs.bookDisplay.classList.remove('hidden');
  BOOK_FIELDS.forEach(([key])=>{
    const card=refs[`${key}Card`];
    const view=refs[`${key}View`];
    if(card) card.style.display='none';
    if(view) view.textContent='';
  });
  refs.emptyBookMessage.textContent='正在讀取老師分享的聯絡簿...';
  refs.emptyBookMessage.style.display='grid';
  refs.editor.classList.add('hidden');
  refs.studentGrid.innerHTML='';
  refs.arrivedCount.textContent='0';
  refs.lateCount.textContent='0';
  refs.leaveCount.textContent='0';
  refs.absentCount.textContent='0';
}
function escapeHtml(text){ return String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function isChineseChar(ch){ return /^[\u3400-\u9fff]$/.test(ch); }
function getBookLineEntries(text){
  const entries=[];
  let cursor=0;
  String(text||'').split('\n').forEach(rawLine=>{
    const trimmed=rawLine.trim();
    if(trimmed){
      const leading=rawLine.match(/^\s*/)?.[0].length || 0;
      entries.push({text:trimmed,start:cursor+leading});
    }
    cursor+=rawLine.length+1;
  });
  return entries;
}
function formatBookText(entries,startNo=1,fieldKey='',key=selectedDate,settings=state.settings){
  const mode=normalizePhoneticMode(settings);
  return entries.map((line,index)=>{
    const body=mode==='zhuyin' ? renderZhuyinOnlyText(line.text,fieldKey,line.start,key) : (mode==='font' ? renderIvsText(line.text,fieldKey,line.start,key) : formatInlineText(line.text));
    return `<div class="book-line"><span class="line-no">${startNo+index}.</span><span>${body}</span></div>`;
  }).join('');
}
function normalizeToken(text){
  return String(text).replace(/[Ａ-Ｚａ-ｚ０-９]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0xFEE0)).replace(/[－—–～〜~]/g,'-').replace(/[．.・‧·]/g,'').replace(/\s+/g,'');
}
function isValidZhuyin(text){
  return /^[\u3105-\u312f\u02d9\u02ca\u02c7\u02cb\u02ea\u02eb\s]+$/.test(String(text||'').trim());
}
function compactZhuyin(text){ return String(text||'').replace(/\s+/g,'').trim(); }
function ivsSelector(variant=0){ return variant>0 ? String.fromCodePoint(0xE01E0+variant) : ''; }
function formatInlineText(text){
  return String(text).split(/([A-Za-zＡ-Ｚａ-ｚ]+(?:\s*[．.・‧·]?\s*)[0-9０-９]+(?:\s*[－—–～〜~-]\s*[0-9０-９]+)?|[A-Za-zＡ-Ｚａ-ｚ]+|[0-9０-９]+(?:\s*[－—–～〜~-]\s*[0-9０-９]+)*)/g).map(part=>{
    if(!part) return '';
    if(/[A-Za-zＡ-Ｚａ-ｚ0-9０-９]/.test(part)) return `<span class="inline-token">${escapeHtml(normalizeToken(part))}</span>`;
    return escapeHtml(part);
  }).join('');
}
function getValidPhoneticMap(fieldKey,fullText,key=selectedDate){
  const day=state.bookPhonetics?.[key] || {};
  const list=Array.isArray(day[fieldKey]) ? day[fieldKey] : [];
  const map=new Map();
  list.forEach(item=>{
    if(!item || !Number.isInteger(item.index) || !isValidZhuyin(item.note)) return;
    if(fullText[item.index]!==item.char) return;
    map.set(item.index,{note:compactZhuyin(item.note),variant:Number(item.variant)||0});
  });
  return map;
}
function getTextForField(fieldKey,key=selectedDate){
  if(fieldKey==='morning') return state.morningNotes?.[key] || '';
  return state.books[key]?.[fieldKey] || '';
}
function renderIvsText(text,fieldKey,lineStart,key,systemFont=false){
  const fullText=getTextForField(fieldKey,key);
  const notes=getValidPhoneticMap(fieldKey,fullText,key);
  return String(text).split(/([A-Za-zＡ-Ｚａ-ｚ]+(?:\s*[．.・‧·]?\s*)[0-9０-９]+(?:\s*[－—–～〜~-]\s*[0-9０-９]+)?|[A-Za-zＡ-Ｚａ-ｚ]+|[0-9０-９]+(?:\s*[－—–～〜~-]\s*[0-9０-９]+)*)/g).map((part,partIndex,parts)=>{
    if(!part) return '';
    if(/[A-Za-zＡ-Ｚａ-ｚ0-9０-９]/.test(part)) return `<span class="inline-token">${escapeHtml(normalizeToken(part))}</span>`;
    const before=parts.slice(0,partIndex).join('').length;
    return [...part].map((ch,i)=>{
      const sourceIndex=lineStart+before+i;
      const note=notes.get(sourceIndex);
      if(systemFont && isChineseChar(ch)){
        const reading=zhuyinForChar(ch,note);
        return reading ? `<ruby>${escapeHtml(ch)}<rt>${escapeHtml(reading)}</rt></ruby>` : escapeHtml(ch);
      }
      if(note && isChineseChar(ch)) return escapeHtml(ch+ivsSelector(note.variant));
      return escapeHtml(ch);
    }).join('');
  }).join('');
}
function zhuyinForChar(ch,note){
  if(note?.note) return note.note;
  return PHONETIC_READINGS[ch]?.[0] || '';
}
function splitZhuyinTone(note){
  const text=compactZhuyin(note);
  const tones=['\u02ca','\u02c7','\u02cb','\u02d9','\u02ea','\u02eb'];
  let tone='';
  const body=[...text].filter(ch=>{
    if(tones.includes(ch)){ tone=ch; return false; }
    return true;
  }).join('');
  return {body,tone};
}
function renderZhuyinOnlyToken(note){
  const {body,tone}=splitZhuyinTone(note);
  return `<span class="zhuyin-only-token"><span class="zhuyin-body">${escapeHtml(body)}</span><span class="zhuyin-tone">${escapeHtml(tone)}</span></span>`;
}
function renderZhuyinOnlyText(text,fieldKey,lineStart,key){
  const fullText=getTextForField(fieldKey,key);
  const notes=getValidPhoneticMap(fieldKey,fullText,key);
  return String(text).split(/([A-Za-zＡ-Ｚａ-ｚ]+(?:\s*[．.・‧·]?\s*)[0-9０-９]+(?:\s*[－—–～〜~-]\s*[0-9０-９]+)?|[A-Za-zＡ-Ｚａ-ｚ]+|[0-9０-９]+(?:\s*[－—–～〜~-]\s*[0-9０-９]+)*)/g).map((part,partIndex,parts)=>{
    if(!part) return '';
    if(/[A-Za-zＡ-Ｚａ-ｚ0-9０-９]/.test(part)) return `<span class="inline-token">${escapeHtml(normalizeToken(part))}</span>`;
    const before=parts.slice(0,partIndex).join('').length;
    return [...part].map((ch,i)=>{
      const sourceIndex=lineStart+before+i;
      if(isChineseChar(ch)){
        const note=zhuyinForChar(ch,notes.get(sourceIndex));
        return note ? renderZhuyinOnlyToken(note) : '';
      }
      return escapeHtml(ch);
    }).join('');
  }).join('');
}
function countdownItems(){
  return state.settings.countdowns.map(event=>window.CSES_COUNTDOWN.describe(event,todayKey())).filter(Boolean);
}
function addCountdown(render=true){
  const id=window.crypto?.randomUUID?.()||'countdown-'+Date.now()+'-'+state.settings.countdowns.length;
  state.settings.countdowns.push({id,title:'',date:''});markCountdownDraft();
  countdownEditorPage=Math.floor((state.settings.countdowns.length-1)/countdownPageSize());
  if(render){renderBook();save();}
  requestAnimationFrame(()=>[...refs.countdownRows.querySelectorAll('[data-countdown-id]')].find(row=>row.dataset.countdownId===id)?.querySelector('input').focus());
}
function renderCountdownEditor(){
  const existing=new Map([...refs.countdownRows.children].map(row=>[row.dataset.countdownId,row]));
  const ids=new Set(state.settings.countdowns.map(item=>item.id));
  for(const [id,row] of existing) if(!ids.has(id))row.remove();
  state.settings.countdowns.forEach((item,index)=>{
    let row=existing.get(item.id);
    if(!row){
      row=document.createElement('div');row.className='countdown-editor-row';row.dataset.countdownId=item.id;
      const title=document.createElement('input');title.type='text';title.maxLength=60;title.placeholder='活動名稱';title.setAttribute('aria-label','活動名稱');title.dataset.countdownField='title';
      const date=document.createElement('input');date.type='date';date.setAttribute('aria-label','目標日期');date.dataset.countdownField='date';
      const actions=document.createElement('div');actions.className='countdown-row-actions';
      const handle=document.createElement('button');handle.type='button';handle.dataset.countdownDrag='';handle.textContent='⠿';handle.title='拖曳排序';handle.setAttribute('aria-grabbed','false');handle.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown');
      const remove=document.createElement('button');remove.type='button';remove.className='countdown-remove';remove.textContent='×';remove.dataset.removeCountdown=item.id;
      actions.append(handle,remove);const preview=document.createElement('output');row.append(title,date,actions,preview);
    }
    for(const field of ['title','date']){const input=row.querySelector('[data-countdown-field="'+field+'"]');if(document.activeElement!==input&&!countdownComposing.has(input)&&input.value!==item[field])input.value=item[field];}
    row.querySelector('[data-countdown-drag]').setAttribute('aria-label','拖曳排序'+(item.title||'倒數日'));
    row.querySelector('[data-remove-countdown]').setAttribute('aria-label','刪除'+(item.title||'倒數日'));
    row.querySelector('output').textContent=window.CSES_COUNTDOWN.describe(item,todayKey())?.text||'';
    if(refs.countdownRows.children[index]!==row)refs.countdownRows.insertBefore(row,refs.countdownRows.children[index]||null);
  });
  refreshCountdownPages();
}

function renderCountdownCard(){
  const items=countdownItems(),show=!copyMode&&state.settings.showCountdown&&items.length>0;
  refs.countdownCard.style.display=show?'':'none';
  refs.countdownPane.classList.toggle('hidden',!show);
  refs.bookContentLayout.dataset.countdown=String(show);
  refs.bookContentLayout.dataset.multipleCountdowns=String(items.length>1);
  refs.countdownView.dataset.axis=state.settings.writingMode==='vertical'&&!cloud.parentShareId?'vertical':'horizontal';

  refs.bookContentLayout.dataset.writingMode=cloud.parentShareId?'horizontal':(copyMode?state.settings.copyFormat.writingMode:state.settings.writingMode);
  const mode=normalizePhoneticMode(state.settings);
  refs.countdownPane.dataset.phoneticMode=mode;
  const format=text=>mode==='zhuyin'?renderZhuyinOnlyText(text,'countdown',0,selectedDate):mode==='font'?renderIvsText(text,'countdown',0,selectedDate,true):formatInlineText(text);
  refs.countdownCard.style.setProperty('--card-weight',Math.max(1,items.length));
  refs.countdownCard.dataset.lineCount=String(items.length);
  refs.bookContentLayout.style.setProperty('--countdown-count',Math.max(1,items.length));
  const rows=Math.min(3,Math.max(1,items.length));
  refs.bookContentLayout.style.setProperty('--countdown-rows',rows);
  refs.bookContentLayout.style.setProperty('--countdown-columns',Math.ceil(Math.max(1,items.length)/rows));
  const lines=items.map(item=>{
    const value=item.days===0?'今天':Math.abs(item.days);
    return '<div class="countdown-line" title="'+item.date.replaceAll('-','/')+'" aria-label="'+escapeHtml('距離 '+item.title+'，'+item.date.replaceAll('-','/')+'，'+item.text)+'"><span class="countdown-prefix">'+format('距離')+'</span> <span class="countdown-event">'+format(item.title)+'</span> <span class="countdown-remaining" data-phase="'+(item.days===0?'today':item.days>0?'until':'since')+'">'+format(item.days===0?'':item.days>0?'還有 ':'已過 ')+'<b>'+format(String(value))+'</b>'+format(item.days===0?'':' 天')+'</span></div>';
  }).join('');
  const signature=JSON.stringify(items.map(item=>[item.id,item.title,item.date,item.days]));
  if(signature!==countdownSignature){countdownIndex=0;countdownSignature=signature;clearInterval(countdownTimer);countdownTimer=null;}
  refs.countdownView.innerHTML=lines;
  showCountdownSlide(countdownIndex);
  const rotate=show&&!editMode&&items.length>1;
  if(!rotate){clearInterval(countdownTimer);countdownTimer=null;}
  else if(!countdownTimer) countdownTimer=setInterval(()=>{
    if(!document.hidden&&!editMode&&!copyMode&&!refs.countdownPane.classList.contains('hidden'))showCountdownSlide(countdownIndex+1);
  },COUNTDOWN_ROTATION_MS);
  return show;
}
function renderBook(){
  ensureDay(selectedDate); const b=state.books[selectedDate]||{};
  const enabled=getEnabledBookFields();
  refs.emptyBookMessage.textContent=enabled.book?'今天尚未填寫聯絡簿':'尚無顯示內容';
  refs.bookDisplay.closest('.contact-panel')?.classList.toggle('editing',editMode);
  applyBookAlign();
  refs.bookDisplay.classList.toggle('vertical-mode',state.settings.writingMode==='vertical'); refs.bookDisplay.classList.toggle('horizontal-mode',state.settings.writingMode!=='vertical');
  const items=BOOK_FIELDS.map(([key])=>[key,refs[key+'Card'],refs[key+'View'],refs[key+'Input']]);
  refs.bookFieldToggles?.querySelectorAll('input[data-book-field]').forEach(toggle=>{
    toggle.checked=!!enabled[toggle.dataset.bookField];
  });
  renderQuickPhrases();
  refs.editor?.querySelectorAll('[data-book-field-panel]').forEach(panel=>{
    panel.classList.toggle('hidden',!enabled[panel.dataset.bookFieldPanel]);
  });
  refs.editor.querySelector('.editor-columns').dataset.book=String(enabled.book);
  refs.editor.querySelector('.editor-columns').dataset.countdown=String(enabled.countdown);
  refs.editor.querySelector('.book-editor-column').hidden=!enabled.book;
  refs.editor.querySelector('[data-quick-phrase-kind="book"]').hidden=!enabled.book;
  refs.markPhoneticBtn.hidden=!enabled.book;
  refs.editor.querySelector('.phonetic-guide').hidden=!enabled.book;
  let any=false, visibleCount=0, nextNo=1; items.forEach(([k,card,view,input],order)=>{ const val=b[k]||''; const entries=getBookLineEntries(val); const weight=Math.max(1,entries.length); view.innerHTML=formatBookText(entries,nextNo,k); input.value=val; card.style.order=order; card.style.setProperty('--card-weight',weight); card.dataset.lineCount=entries.length; card.style.display=enabled[k]&&entries.length?'':'none'; if(enabled[k]&&entries.length){ any=true; visibleCount++; nextNo+=entries.length; } });
  const hasCountdown=renderCountdownCard();
  refs.bookContentLayout.classList.toggle('hidden',editMode);
  refs.bookContentLayout.dataset.book=String(enabled.book||!hasCountdown);
  refs.copyBooks.classList.toggle('hidden',!copyMode||(!enabled.book&&hasCountdown));
  if(editMode) renderCountdownEditor();
  refs.bookDisplay.dataset.visibleCount=visibleCount;
  refs.emptyBookMessage.style.display= any ? 'none':'grid'; refs.editor.classList.toggle('hidden',!editMode); refs.bookDisplay.classList.toggle('hidden',editMode || copyMode || (!enabled.book&&hasCountdown)); refs.editBtn.textContent=editMode?'返回':'編輯';
  if(copyMode){
    renderCopyDateOptions();
    renderCopyBooks();
  }else fitBookTextSoon();
  syncFormatControls();
  if(editMode) requestAnimationFrame(()=>{refreshCountdownPages();syncEditorLineNumbers(refs.homeworkInput);});
}
function renderMorning(){
  if(!refs.morningPanel) return;
  ensureDay(selectedDate);
  const visible=!cloud.parentShareId && state.settings.showMorning===true;
  refs.morningPanel.classList.toggle('editing',morningEditMode);
  refs.morningPanel.classList.toggle('hidden',!visible);
  if(!visible) return;
  if(refs.morningDateLabel) refs.morningDateLabel.textContent=compactDate(selectedDate);
  renderQuickPhrases();
  const text=state.morningNotes?.[selectedDate] || '';
  const entries=getBookLineEntries(text);
  refs.morningView.innerHTML=formatBookText(entries,1,'morning');
  refs.morningInput.value=text;
  refs.morningDisplay.classList.toggle('vertical-mode',state.settings.writingMode==='vertical');
  refs.morningDisplay.classList.toggle('horizontal-mode',state.settings.writingMode!=='vertical');
  refs.morningDisplay.dataset.visibleCount=entries.length ? 1 : 0;
  refs.morningEditor.classList.toggle('hidden',!morningEditMode);
  refs.morningDisplay.classList.toggle('hidden',morningEditMode);
  refs.morningEditBtn.textContent=morningEditMode?'返回':'編輯';
  refs.morningCard.style.display=entries.length ? '' : 'none';
  refs.emptyMorningMessage.style.display=entries.length ? 'none' : 'grid';
  if(morningEditMode) syncEditorLineNumbers(refs.morningInput);
  fitBookTextSoon();
}
function fitBookTextSoon(){ requestAnimationFrame(()=>requestAnimationFrame(fitBookText)); }
function fitBookText(){
  const settings=copyMode?state.settings.copyFormat:state.settings;
  const scale=settings.fontScale||1;
  const cards=copyMode ? [...refs.copyBooks.querySelectorAll('.book-card')]
    : [refs.homeworkCard,refs.morningCard].filter(card=>card && card.style.display!=='none' && !card.closest('.book-display')?.classList.contains('hidden'));
  const targets=Array.from(cards).map(card=>{
    const text=card.querySelector('.book-text'), title=card.querySelector('h2');
    if(!text) return null;
    // Text can overflow inside its clipped container without changing the card's
    // scroll size, especially when vertical columns extend toward the left.
    const overflows=()=>{
      if(card.scrollHeight>card.clientHeight+1 || card.scrollWidth>card.clientWidth+1 || text.scrollHeight>text.clientHeight+1 || text.scrollWidth>text.clientWidth+1 || (title&&(title.scrollHeight>title.clientHeight+1 || title.scrollWidth>title.clientWidth+1))) return true;
      const bounds=text.getBoundingClientRect();
      return [...text.querySelectorAll('.book-line,.book-line > span,.countdown-line')].some(line=>{
        if(line.classList.contains('countdown-line')&&(line.scrollHeight>line.clientHeight+1||line.scrollWidth>line.clientWidth+1)) return true;
        const event=line.classList.contains('countdown-line')?line.querySelector('.countdown-event'):null;
        if(event&&(event.scrollHeight>event.clientHeight+1||event.scrollWidth>event.clientWidth+1)) return true;
        const rect=line.getBoundingClientRect();
        return rect.left<bounds.left-1 || rect.right>bounds.right+1 || rect.top<bounds.top-1 || rect.bottom>bounds.bottom+1;
      });
    };
    text.style.fontSize=''; if(title) title.style.fontSize='';
    const setSize=size=>{
      const priority=copyMode||card===refs.homeworkCard ? 'important' : '';
      text.style.setProperty('font-size',size+'px',priority);
      const titleSize=card===refs.morningCard
        ? Math.min(size*1.4,18*state.settings.systemFontScale)
        : Math.min(size*.78,34*scale);
      title?.style.setProperty('font-size',titleSize+'px',priority);
      if(card.closest('.vertical-mode')){
        text.style.setProperty('--vertical-text-height',text.clientHeight+'px');
        if(card.closest('[data-phonetic-mode="zhuyin"]')) text.querySelectorAll('.book-line').forEach(line=>{
          const number=line.querySelector('.line-no'),body=line.lastElementChild;
          if(!number||body===number) return;
          const numberStyle=getComputedStyle(number),lineStyle=getComputedStyle(line);
          const occupied=number.getBoundingClientRect().height+(parseFloat(numberStyle.marginTop)||0)+(parseFloat(numberStyle.marginBottom)||0)+(parseFloat(lineStyle.rowGap)||0);
          body.style.maxHeight=Math.max(1,text.clientHeight-occupied-1)+'px';
        });
      }
      if(copyMode) text.style.setProperty('--copy-text-height',text.clientHeight+'px');
    };
    const display=copyMode ? card.closest('.book-display') : refs.bookDisplay;
    const minSize=copyMode ? .25 : (document.body.classList.contains('screen-fit')&&window.innerHeight<420 ? 6 : (Number(display.dataset.visibleCount)>1 ? 12 : 14));
    return {setSize,overflows,minSize,card};
  }).filter(Boolean);
  // Copy dates share one size, measured with every date at that same size.
  // Each ordinary text panel fits independently of the countdown.
  const groups=copyMode?[targets]:targets.map(target=>[target]);
  for(const group of groups){
    if(!group.length) continue;
    const setSize=size=>group.forEach(target=>target.setSize(size));
    if(copyMode&&!settings.autoFit){setSize(settings.fontSize);continue;}
    const overflows=()=>group.some(target=>target.overflows());
    const minSize=Math.max(...group.map(target=>target.minSize));
    const requestedSize=21*scale;
    if(!copyMode){setSize(requestedSize);if(!overflows())continue;}
    let low=minSize,high=copyMode?(copyDates.size===1||settings.writingMode!=='vertical'?96:60)*scale:requestedSize,best=low;
    for(let i=0;i<12;i++){
      const size=(low+high)/2;
      setSize(size);
      const overflow=overflows();
      if(overflow) high=size; else { best=size; low=size; }
    }
    setSize(best);
    while(best>minSize && overflows()){
      best=Math.max(minSize,best-.25);
      setSize(best);
    }
    setSize(best);
  }
  fitCountdownText();
  if(refs.formatPanel.open&&formatContext==='copy') syncFormatControls();
}
function bookInputEntries(){
  return [...BOOK_FIELDS.map(([field])=>[field,refs[field+'Input']]),['morning',refs.morningInput]];
}
function contactBookInputEntries(){ return bookInputEntries().filter(([field])=>field!=='morning'); }
function writeMorningFromInput(){
  ensureDay(selectedDate);
  state.morningNotes[selectedDate]=refs.morningInput?.value || '';
  pruneInvalidPhonetics(selectedDate,'morning',state.morningNotes[selectedDate] || '');
  syncEditorLineNumbers(refs.morningInput);
}
function pruneInvalidPhonetics(dateKeyValue,fieldKey,text){
  const day=state.bookPhonetics?.[dateKeyValue];
  const list=day?.[fieldKey];
  if(!Array.isArray(list)) return;
  const kept=list.filter(item=>item && Number.isInteger(item.index) && text[item.index]===item.char && isValidZhuyin(item.note));
  if(kept.length) day[fieldKey]=kept;
  else delete day[fieldKey];
}
function writeBookFromInputs(){
  ensureDay(selectedDate);
  state.books[selectedDate]={...(state.books[selectedDate]||{}),...Object.fromEntries(contactBookInputEntries().map(([field,input])=>[field,input.value]))};
  BOOK_FIELDS.forEach(([field])=>pruneInvalidPhonetics(selectedDate,field,state.books[selectedDate][field]||''));
  syncEditorLineNumbers(refs.homeworkInput);
}
function textareaFieldKey(textarea){
  const found=bookInputEntries().find(([,input])=>input===textarea);
  return found?.[0] || '';
}
function phoneticTargetFromTextarea(textarea){
  const field=textareaFieldKey(textarea);
  const value=textarea.value;
  const start=textarea.selectionStart ?? 0;
  const end=textarea.selectionEnd ?? start;
  let index=-1;
  if(end>start){
    for(let i=start;i<end;i++){ if(isChineseChar(value[i])){ index=i; break; } }
  }else if(isChineseChar(value[start])){
    index=start;
  }else if(start>0 && isChineseChar(value[start-1])){
    index=start-1;
  }
  if(index<0) return null;
  return {field,textarea,index,char:value[index]};
}
function capturePhoneticSelection(textarea){
  const target=phoneticTargetFromTextarea(textarea);
  if(target) lastPhoneticSelection={field:target.field,index:target.index,char:target.char};
}
function currentPhoneticTarget(){
  const activeTextarea=bookInputEntries().map(([,input])=>input).find(input=>input===document.activeElement);
  const activeTarget=activeTextarea ? phoneticTargetFromTextarea(activeTextarea) : null;
  if(activeTarget) return activeTarget;
  if(!lastPhoneticSelection) return null;
  const textarea=bookInputEntries().find(([field])=>field===lastPhoneticSelection.field)?.[1];
  if(!textarea) return null;
  const value=textarea.value;
  if(value[lastPhoneticSelection.index]!==lastPhoneticSelection.char) return null;
  return {...lastPhoneticSelection,textarea};
}
function existingPhoneticForTarget(target){
  const list=state.bookPhonetics?.[selectedDate]?.[target.field] || [];
  return list.find(item=>item.index===target.index && item.char===target.char);
}
function renderPhoneticChoices(target,selectedNote=''){
  const choices=PHONETIC_CANDIDATES[target.char] || [];
  refs.phoneticChoices.innerHTML='';
  if(!choices.length){
    refs.phoneticChoices.innerHTML='<span class="subtle">這個字暫無內建候選，會使用字型預設注音。</span>';
    selectedPhoneticVariant=0;
    refs.phoneticInput.value='';
    return;
  }
  choices.forEach((note,variant)=>{
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='phonetic-choice';
    btn.textContent=note;
    btn.dataset.variant=String(variant);
    btn.classList.toggle('active',compactZhuyin(selectedNote)===note);
    btn.onclick=()=>{
      selectedPhoneticVariant=variant;
      refs.phoneticInput.value=note;
      refs.phoneticChoices.querySelectorAll('.phonetic-choice').forEach(el=>el.classList.toggle('active',el===btn));
    };
    refs.phoneticChoices.appendChild(btn);
  });
  const matchIndex=choices.indexOf(compactZhuyin(selectedNote));
  selectedPhoneticVariant=matchIndex>=0 ? matchIndex : 0;
}
function openPhoneticEditor(){
  if(document.activeElement===refs.morningInput) writeMorningFromInput();
  else writeBookFromInputs();
  const target=currentPhoneticTarget();
  if(!target){ alert('請先在文字框中選取一個中文字，再按「標注破音」。'); return; }
  selectedPhoneticTarget=target;
  const existing=existingPhoneticForTarget(target);
  refs.phoneticChar.textContent=target.char;
  refs.phoneticInput.value=existing?.note || '';
  selectedPhoneticVariant=Number(existing?.variant)||0;
  renderPhoneticChoices(target,existing?.note || '');
  refs.phoneticDialog.showModal();
  setTimeout(()=>refs.phoneticInput.focus(),0);
}
function savePhoneticAnnotation(){
  if(!selectedPhoneticTarget) return;
  const note=compactZhuyin(refs.phoneticInput.value);
  const choices=PHONETIC_CANDIDATES[selectedPhoneticTarget.char] || [];
  if(!choices.length){ alert('這個字暫無內建破音候選，會使用字型預設注音。'); return; }
  if(!isValidZhuyin(note) || !choices.includes(note)){ alert('請先點選一個候選讀音。'); return; }
  ensureDay(selectedDate);
  if(selectedPhoneticTarget.field==='morning') writeMorningFromInput();
  else writeBookFromInputs();
  const target=selectedPhoneticTarget;
  if(getTextForField(target.field)[target.index]!==target.char){ alert('文字已變更，請重新選取要標注的字。'); return; }
  const matchedVariant=choices.indexOf(note);
  const variant=matchedVariant>=0 ? matchedVariant : selectedPhoneticVariant;
  const day=state.bookPhonetics[selectedDate];
  const list=Array.isArray(day[target.field]) ? day[target.field].filter(item=>item.index!==target.index) : [];
  list.push({index:target.index,char:target.char,note,variant});
  list.sort((a,b)=>a.index-b.index);
  day[target.field]=list;
  state.settings.phoneticMode=state.settings.phoneticMode==='zhuyin' ? 'zhuyin' : 'font';
  refs.phoneticDialog.close();
  applyFormatSettings();
  renderBook();
  renderMorning();
  save();
}
function clearPhoneticAnnotation(){
  if(!selectedPhoneticTarget) return;
  const day=state.bookPhonetics?.[selectedDate];
  const list=day?.[selectedPhoneticTarget.field];
  if(Array.isArray(list)){
    const kept=list.filter(item=>item.index!==selectedPhoneticTarget.index);
    if(kept.length) day[selectedPhoneticTarget.field]=kept;
    else delete day[selectedPhoneticTarget.field];
  }
  refs.phoneticDialog.close();
  renderBook();
  renderMorning();
  save();
}
function teacherWelcomeHint(){
  const name=String(cloud.user?.displayName || cloud.user?.email?.split('@')[0] || '教師').trim();
  return `歡迎${name}老師登入，點擊日期可以預先編輯之後的功課。`;
}
function updateCloudUi(message){
  const shareMode=!!cloud.parentShareId;
  document.body.classList.toggle('parent-share-mode',shareMode);
  refs.signInBtn.disabled=shareMode || !cloud.configured || !!cloud.user;
  refs.signOutBtn.disabled=shareMode || !cloud.user;
  refs.publishShareBtn.disabled=shareMode || !cloud.user;
  refs.copyShareBtn.disabled=shareMode || !cloud.user;
  if(refs.shareAttendanceToggle) refs.shareAttendanceToggle.disabled=shareMode || !cloud.user;
  if(shareMode){
    if(refs.cloudModeLabel) refs.cloudModeLabel.textContent='家長分享模式';
    if(refs.cloudHint) refs.cloudHint.textContent=message || '正在讀取老師分享的聯絡簿。';
    setStorageStatus('家長只讀分享頁','readonly');
    return;
  }
  if(!cloud.configured){
    if(refs.cloudModeLabel) refs.cloudModeLabel.textContent='本機模式';
    if(refs.cloudHint) refs.cloudHint.textContent='本系統可以單機使用亦可登入 Google 帳號。';
    setStorageStatus('已自動儲存於本機','local');
    return;
  }
  if(cloud.user){
    if(refs.cloudModeLabel) refs.cloudModeLabel.textContent='教師雲端同步';
    if(refs.cloudHint) refs.cloudHint.textContent=message && !/同步|教師雲端資料/.test(message) ? message : teacherWelcomeHint();
    setStorageStatus(message && /失敗/.test(message) ? message : (message && /已同步/.test(message) ? message : '已同步到教師雲端'),message && /失敗/.test(message) ? 'error' : 'cloud');
    return;
  }
  if(refs.cloudModeLabel) refs.cloudModeLabel.textContent='雲端待登入';
  if(refs.cloudHint) refs.cloudHint.textContent=message || '本系統可以單機使用亦可登入 Google 帳號。';
  setStorageStatus('未登入，先儲存在本機','local');
}
async function initCloud(){
  updateCloudUi();
  if(!cloud.configured){
    if(cloud.parentShareId) updateCloudUi('Firebase 尚未設定，無法讀取家長分享頁。');
    return;
  }
  try{
    const appMod=await import(`https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-app.js`);
    const authMod=await import(`https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-auth.js`);
    const dbMod=await import(`https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-firestore.js`);
    const app=appMod.initializeApp(firebaseConfig);
    cloud.auth=authMod.getAuth(app);
    cloud.db=dbMod.getFirestore(app);
    cloud.provider=new authMod.GoogleAuthProvider();
    cloud.api={...authMod,...dbMod};
    if(cloud.parentShareId){
      await loadParentShare();
      return;
    }
    cloud.api.onAuthStateChanged(cloud.auth,user=>{
      if(cloud.user?.uid!==user?.uid){
        refs.shareAttendanceToggle.checked=false;
        clearTimeout(cloudSaveTimer);
        pendingAttendanceEdits.length=0;
        attendanceWrites.clear();
      }
      cloud.user=user;
      if(user) subscribeTeacherData();
      else {
        if(cloud.unsubscribe) cloud.unsubscribe();
        cloud.unsubscribe=null;
        updateCloudUi();
      }
    });
  }catch(err){
    console.error(err);
    updateCloudUi('Firebase 載入失敗，先使用本機模式。');
  }
}
function teacherDocRef(){
  return cloud.api.doc(cloud.db,'teachers',cloud.user.uid,'classes',getClassId());
}
function publicShareDocRef(shareId=getShareId()){
  return cloud.api.doc(cloud.db,'publicShares',shareId);
}
function serializeTeacherState(){
  return {
    students:state.students,
    books:state.books,
    bookFields:state.bookFields || {},
    bookPhonetics:state.bookPhonetics || {},
    morningNotes:state.morningNotes || {},
    attendance:state.attendance,
    settings:state.settings,
    className:getClassName(),
    updatedAt:cloud.api.serverTimestamp()
  };
}
function serializePublicShare(){
  const shareAttendance=refs.shareAttendanceToggle?.checked===true;
  const today=todayKey();
  const publicDates=[...new Set([today,...Object.keys(state.books).filter(key=>key>=today)])].sort();
  const students=shareAttendance ? state.students.map(({seat})=>({seat})) : [];
  const records={};
  for(const {seat} of students){
    const status=state.attendance[today]?.[seat]?.status;
    if(['ontime','late','leave'].includes(status)) records[seat]={status};
  }
  return {
    ownerUid:cloud.user.uid,
    classId:getClassId(),
    className:getClassName(),
    sharedDate:today,
    shareAttendance,
    books:Object.fromEntries(publicDates.map(key=>[key,{homework:state.books[key]?.homework || ''}])),
    bookFields:Object.fromEntries(publicDates.map(key=>[key,{book:true,homework:true}])),
    bookPhonetics:{},
    attendance:shareAttendance ? {[today]:records} : {},
    students,
    settings:{
      writingMode:'horizontal',
      fontScale:state.settings.fontScale,
      lineHeightScale:state.settings.lineHeightScale,
      fontFamily:state.settings.fontFamily,
      systemFontFamily:state.settings.systemFontFamily,
      systemFontScale:state.settings.systemFontScale,
      phoneticMode:'none',
      textAlign:'left',
      showCountdown:state.settings.showCountdown,
      countdowns:state.settings.showCountdown?state.settings.countdowns.filter(item=>window.CSES_COUNTDOWN.describe(item,today)):[],
      className:state.settings.className || ''
    },
    updatedAt:cloud.api.serverTimestamp()
  };
}
function parentShareDisplayDate(){ return todayKey(); }
function parentShareClassLabel(data={}){
  const settingsLabel=String(data.settings?.className || '').trim();
  return settingsLabel || classLabelFromTitle(data.className) || '班級';
}
function trackAttendanceEdit(edit){
  if(cloud.user) pendingAttendanceEdits.push({...edit,revision:++attendanceEditRevision});
}
function acknowledgeAttendanceEdits(syncId){
  const revision=attendanceWrites.get(syncId);
  if(revision===undefined) return;
  while(pendingAttendanceEdits.length && pendingAttendanceEdits[0].revision<=revision){
    pendingAttendanceEdits.shift();
  }
  for(const [id,writtenRevision] of attendanceWrites){
    if(writtenRevision<=revision) attendanceWrites.delete(id);
  }
}
function applyPendingAttendanceEdits(attendance){
  for(const {date,records,clearDay,clearAll} of pendingAttendanceEdits){
    if(clearAll){
      attendance={};
    }else if(clearDay){
      delete attendance[date];
    }else{
      const day=attendance[date] ||= {};
      for(const [seat,record] of Object.entries(records)){
        if(record) day[seat]=record;
        else delete day[seat];
      }
    }
  }
  return attendance;
}
function applyStateFromCloud(nextState){
  isApplyingRemoteState=true;
  const incoming=normalizeState(nextState);
  // A cloud snapshot may predate attendance changes that are still being saved.
  incoming.attendance=applyPendingAttendanceEdits(incoming.attendance);
  if(countdownDraft){const result=window.CSES_COUNTDOWN.resolveDraft(incoming.settings.countdowns,countdownDraft);incoming.settings.countdowns=result.events;if(result.acknowledged)countdownDraft=null;}
  state=incoming;
  ensureDay(selectedDate);
  localStorage.setItem(STORAGE_KEY,JSON.stringify(state));
  refs.lateTime.value=state.settings.lateTime;
  refs.fontFamilySelect.value=state.settings.fontFamily || 'default';
  refs.phoneticModeSelect.value=state.settings.phoneticMode || 'none';
  refs.classNameInput.value=state.settings.className || '';
  syncPanelToggles();
  updateLateTimeDisplay();
  applyLayout();
  renderAll();
  if(refs.lastSaved) refs.lastSaved.textContent='最後同步：'+nowTime();
  if(pendingAttendanceEdits.length) setStorageStatus('已儲存本機，等待雲端同步','saving');
  else setStorageStatus('已同步到教師雲端','cloud');
  isApplyingRemoteState=false;
  if(countdownDraft&&!countdownComposing.size) queueCloudSave();
}
async function subscribeTeacherData(){
  updateCloudUi('正在同步教師雲端資料...');
  if(cloud.unsubscribe) cloud.unsubscribe();
  const uid=cloud.user.uid;
  const ref=teacherDocRef();
  const snap=await cloud.api.getDoc(ref);
  if(cloud.user?.uid!==uid) return;
  if(!snap.exists()){
    await cloud.api.setDoc(ref,serializeTeacherState());
    if(cloud.user?.uid!==uid) return;
    updateCloudUi('已建立教師雲端資料，並上傳目前本機內容。');
  }
  cloud.unsubscribe=cloud.api.onSnapshot(ref,{includeMetadataChanges:true},docSnap=>{
    if(cloud.user?.uid!==uid || !docSnap.exists() || docSnap.metadata.hasPendingWrites) return;
    const data=docSnap.data();
    if(!docSnap.metadata.fromCache) acknowledgeAttendanceEdits(data.attendanceSyncId);
    applyStateFromCloud(data);
    if(!pendingAttendanceEdits.length) updateCloudUi('雲端資料已同步。');
  },err=>{
    console.error(err);
    updateCloudUi('雲端同步暫時失敗，仍保留本機資料。');
  });
}
function queueCloudSave(){
  if(!cloud.user || !cloud.api || !cloud.db || countdownComposing.size) return;
  setStorageStatus('已儲存本機，等待雲端同步','saving');
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer=setTimeout(async()=>{
    cloudSaveTimer=null;
    const uid=cloud.user.uid;
    const payload=serializeTeacherState();
    const latestEdit=pendingAttendanceEdits.at(-1);
    if(latestEdit){
      // An older write may be confirmed while a newer edit is still pending.
      payload.attendanceSyncId=crypto.randomUUID?.() || `${Date.now()}-${latestEdit.revision}-${Math.random()}`;
      attendanceWrites.set(payload.attendanceSyncId,latestEdit.revision);
    }
    try{
      await cloud.api.setDoc(teacherDocRef(),payload);
      if(cloud.user?.uid===uid && !pendingAttendanceEdits.length){
        updateCloudUi('已同步到教師雲端：'+nowTime());
      }
    }catch(err){
      attendanceWrites.delete(payload.attendanceSyncId);
      if(cloud.user?.uid!==uid) return;
      console.error(err);
      setStorageStatus('雲端同步失敗，本機已保留','error');
      updateCloudUi('雲端儲存失敗，已先保留在本機。');
    }
  },650);
}
async function signInTeacher(){
  if(!cloud.configured){ showInfo('Firebase 尚未設定','<p>請先在 firebase-config.js 填入 Firebase 專案設定，再重新開啟此頁。</p>'); return; }
  if(!cloud.auth || !cloud.provider){ updateCloudUi('Firebase 正在載入，請稍候再試。'); return; }
  try{ await cloud.api.signInWithPopup(cloud.auth,cloud.provider); }
  catch(err){ console.error(err); updateCloudUi('登入取消或失敗，資料仍保留在本機。'); }
}
async function signOutTeacher(){
  if(!cloud.auth) return;
  await cloud.api.signOut(cloud.auth);
}
async function saveBookAndPublishShare(){
  writeBookFromInputs();
  editMode=false;
  renderBook();
  save();
  if(!cloud.user || !cloud.api || !cloud.db){
    refs.autosaveHint.textContent='已儲存；登入教師 Google 帳號後才能更新家長分享。';
    updateCloudUi('已儲存；登入後可更新家長分享。');
    return;
  }
  const originalContent=[...refs.saveBookBtn.childNodes];
  refs.saveBookBtn.disabled=true;
  refs.saveBookBtn.textContent='更新中...';
  try{
    const published=await publishParentShare({showDialog:false,copyLink:false});
    refs.autosaveHint.textContent=published ? '已儲存並更新家長分享：'+nowTime()+'；預排內容會到當天才顯示。' : '已儲存；家長分享更新失敗，請稍後再試。';
  }finally{
    refs.saveBookBtn.disabled=false;
    refs.saveBookBtn.replaceChildren(...originalContent);
  }
}
async function publishParentShare(options={}){
  const showDialog=options.showDialog!==false;
  const copyLink=options.copyLink!==false;
  if(!cloud.user){
    if(showDialog) showInfo('尚未登入','<p>請先用教師 Google 帳號登入，再更新家長分享。</p>');
    else updateCloudUi('已儲存；登入後可更新家長分享。');
    return false;
  }
  try{
    const share=serializePublicShare();
    await cloud.api.setDoc(publicShareDocRef(),share);
    if(copyLink) await copyParentShareLink(false);
    const shareNote=share.shareAttendance ? '家長頁會顯示當天聯絡簿及座號簽到狀態。預排的聯絡簿會到指定日期才顯示。' : '家長頁會顯示當天聯絡簿。預排的聯絡簿會到指定日期才顯示。';
    if(showDialog) showInfo('家長分享已更新',`<p>家長連結已複製，可傳給家長：</p><p><b>${escapeHtml(parentShareLink())}</b></p><p>${shareNote}</p>`);
    else updateCloudUi('已更新家長分享：'+nowTime());
    return true;
  }catch(err){
    console.error(err);
    const message=err?.code==='permission-denied'
      ? '無法更新家長分享：目前線上的 Firestore 規則尚未允許新版分享欄位，請發布更新後的 firestore.rules。'
      : '無法更新家長分享，請稍後再試。';
    if(showDialog) showInfo('分享失敗',`<p>${escapeHtml(message)}</p>`);
    else updateCloudUi(message);
    return false;
  }
}
function parentShareLink(){
  const url=new URL(location.href);
  url.searchParams.set('share',getShareId());
  return url.toString();
}
async function copyParentShareLink(showMessage=true){
  const link=parentShareLink();
  try{ await navigator.clipboard.writeText(link); if(showMessage) updateCloudUi('家長分享連結已複製。'); }
  catch(e){ if(showMessage) showInfo('家長分享連結',`<p>${escapeHtml(link)}</p>`); }
}
async function loadParentShare(){
  updateCloudUi('正在讀取家長分享聯絡簿...');
  try{
    const snap=await cloud.api.getDoc(publicShareDocRef(cloud.parentShareId));
    if(!snap.exists()){ updateCloudUi('找不到這個分享連結，請向老師確認連結是否正確。'); return; }
    const data=snap.data();
    selectedDate=parentShareDisplayDate(data);
    cloud.parentShareLoaded=true;
    refs.datePicker.value=selectedDate;
    const shareAttendance=data.shareAttendance===true && Object.hasOwn(data.attendance || {},selectedDate);
    if(shareAttendance) cloud.parentAttendanceDate=selectedDate;
    state=normalizeState({
      students:shareAttendance ? (data.students || []).map(({seat})=>({seat})) : [],
      books:data.books || {},
      bookFields:data.bookFields || {},
      attendance:shareAttendance ? {[selectedDate]:data.attendance[selectedDate]} : {},
      settings:{...data.settings,showCountdown:data.settings?.showCountdown===true,countdowns:data.settings?.showCountdown===true?data.settings.countdowns||[]:[],writingMode:'horizontal',phoneticMode:'none',textAlignByMode:{},className:parentShareClassLabel(data)}
    });
    ensureDay(selectedDate);
    refs.classNameInput.value=state.settings.className || '';
    refs.lunarText.textContent=getClassName();
    renderAll();
    updateCloudUi('已載入老師分享的聯絡簿。');
  }catch(err){
    console.error(err);
    updateCloudUi('讀取分享資料失敗，請稍後再試。');
  }
}
function dismissAttendanceFeedback(){
  clearTimeout(attendanceFeedbackTimer);
  attendanceFeedbackTimer=null;
  refs.attendanceFeedback.hidden=true;
  refs.attendanceFeedback.querySelector('.attendance-feedback-animation')?.remove();
  if(attendanceFeedbackObjectURL){
    URL.revokeObjectURL(attendanceFeedbackObjectURL);
    attendanceFeedbackObjectURL=null;
  }
}
function fetchAttendanceGif(src){
  // Cache completed bytes, not a running image: every new prompt gets its own GIF instance.
  if(!attendanceFeedbackGifCache.has(src)){
    const pending=fetch(src).then(response=>{
      if(!response.ok) throw new Error('Attendance GIF unavailable');
      return response.blob();
    }).catch(error=>{
      attendanceFeedbackGifCache.delete(src);
      throw error;
    });
    attendanceFeedbackGifCache.set(src,pending);
  }
  return attendanceFeedbackGifCache.get(src);
}
function showAttendanceFeedback(kind){
  dismissAttendanceFeedback();
  const feedback=refs.attendanceFeedback;
  const celebrate=kind==='celebrate';
  const duration=celebrate?6600:3200; // 3 × 2.2 s; 1 × 3.2 s.
  feedback.dataset.kind=kind;
  refs.attendanceFeedbackMessage.textContent=celebrate?'全班到齊，你們真棒':'下次要準時喔！';
  const asset=celebrate?'snoopy-highfive':'maruko-comfort';
  const gifSrc='assets/characters/'+asset+'.gif?v=20261222-play-count';
  const stillSrc='assets/characters/'+asset+'-still.png';
  const picture=document.createElement('picture');
  picture.className='attendance-feedback-animation';
  const still=document.createElement('source');
  still.media='(prefers-reduced-motion: reduce)';
  still.srcset=stillSrc;
  const image=document.createElement('img');
  image.alt='';
  image.width=420;
  image.height=260;
  picture.append(still,image);
  feedback.querySelector('.attendance-feedback-art').append(picture);
  // The original prompt may be dismissed or replaced while image data is loading.
  const isCurrent=()=>!feedback.hidden&&feedback.querySelector('.attendance-feedback-animation')===picture;
  const closeCurrent=()=>{if(isCurrent()) dismissAttendanceFeedback();};
  let started=false;
  const startPlaybackTimer=()=>{
    if(!isCurrent()||started) return;
    started=true;
    clearTimeout(attendanceFeedbackTimer);
    attendanceFeedbackTimer=setTimeout(closeCurrent,duration);
  };
  image.addEventListener('load',()=>requestAnimationFrame(startPlaybackTimer),{once:true});
  image.addEventListener('error',startPlaybackTimer,{once:true});
  void feedback.offsetWidth;
  feedback.hidden=false;
  // Never leave a prompt open indefinitely if fetching or decoding the artwork stalls.
  attendanceFeedbackTimer=setTimeout(closeCurrent,duration+4000);
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    image.src=stillSrc;
  }else{
    fetchAttendanceGif(gifSrc).then(blob=>{
      if(!isCurrent()) return;
      // A complete, fresh Blob URL guarantees the GIF starts on its first frame.
      attendanceFeedbackObjectURL=URL.createObjectURL(blob);
      image.src=attendanceFeedbackObjectURL;
    }).catch(()=>{
      if(isCurrent()) image.src=gifSrc;
    });
  }
}
function updateAttendanceFeedback(on,lateSeats,allowFeedback){
  const previous=attendanceFeedbackSnapshot;
  const allOnTime=state.students.length>0 && on===state.students.length;
  const next={date:selectedDate,allOnTime,lateSeats};
  attendanceFeedbackSnapshot=next;
  const activeDate=selectedDate===todayKey() && !cloud.parentShareId && state.settings.showAttendance && !copyMode;
  if(!activeDate || previous?.date!==next.date ||
    (refs.attendanceFeedback.dataset.kind==='celebrate' && !allOnTime) ||
    (refs.attendanceFeedback.dataset.kind==='reminder' && lateSeats.size===0)){
    dismissAttendanceFeedback();
  }
  // Only a fresh check-in or manual attendance correction may play a prompt.
  // Loading, switching dates, roster edits and cloud echoes only update the baseline.
  if(!activeDate || !allowFeedback || previous?.date!==next.date) return;
  if(allOnTime && !previous.allOnTime) showAttendanceFeedback('celebrate');
  else if([...lateSeats].some(seat=>!previous.lateSeats.has(seat))) showAttendanceFeedback('reminder');
}
function renderAttendance({feedback=false}={}){
  if(cloud.parentShareId){
    const visible=cloud.parentAttendanceDate===selectedDate;
    document.body.classList.toggle('share-attendance-enabled',visible);
    if(!visible){
      refs.studentGrid.replaceChildren();
      return;
    }
  }
  ensureDay(selectedDate); const rec=state.attendance[selectedDate]; refs.studentGrid.innerHTML=''; let on=0,late=0,leave=0;
  const lateSeats=new Set();
  state.students.forEach(st=>{ const r=rec[st.seat]; if(r?.status==='ontime') on++; if(r?.status==='late'){late++;lateSeats.add(st.seat);} if(r?.status==='leave') leave++;
    const btn=document.createElement('button');
    const status=r?.status||'absent';
    btn.className='student-btn '+status;
    btn.innerHTML=`<div class="seat">${st.seat}</div><div class="name">${escapeHtml(st.name||'')}</div>`;
    const statusLabel=ATTENDANCE_STATUS_LABELS[status]||ATTENDANCE_STATUS_LABELS.absent;
    btn.setAttribute('aria-label',`${st.seat}${cloud.parentShareId?'':' '+(st.name||'')}，${statusLabel}`);
    if(!cloud.parentShareId) btn.onclick=()=>studentClick(st.seat);
    refs.studentGrid.appendChild(btn);
  });
  refs.arrivedCount.textContent=on+late; refs.lateCount.textContent=late; refs.leaveCount.textContent=leave; refs.absentCount.textContent=state.students.length-on-late-leave;
  updateAttendanceFeedback(on,lateSeats,feedback);
  updateAttendanceTileSizing();
  window.CSES_CLASSROOM_TOOLS?.refresh();
}
function studentClick(seat){ const rec=state.attendance[selectedDate][seat]; if(!rec){ markSeat(seat,'auto'); return; } openStudent(seat); }
function markSeat(seat,mode){
  if(!seat) return;
  if(mode==='absent'){
    delete state.attendance[selectedDate][seat];
  } else if(mode==='leave'){
    state.attendance[selectedDate][seat]={status:'leave',time:'請假',updatedAt:new Date().toISOString()};
  } else {
    const t=nowTime().slice(0,5);
    const status=mode==='ontime' || mode==='late' ? mode : (t<=state.settings.lateTime?'ontime':'late');
    state.attendance[selectedDate][seat]={status,time:t,updatedAt:new Date().toISOString()};
  }
  trackAttendanceEdit({date:selectedDate,records:{[seat]:state.attendance[selectedDate][seat] ?? null}});
  renderAttendance({feedback:true});
  save();
}
function markAllOnTime(){
  if(!state.students.length) return;
  if(!confirm(`確定將 ${displayDate(selectedDate)} 的全班標記為準時出席？`)) return;
  ensureDay(selectedDate);
  const time=nowTime().slice(0,5);
  const updatedAt=new Date().toISOString();
  const records=Object.fromEntries(state.students.map(({seat})=>[seat,{status:'ontime',time,updatedAt}]));
  Object.assign(state.attendance[selectedDate],records);
  trackAttendanceEdit({date:selectedDate,records});
  renderAttendance({feedback:true});
  save();
}
function clearAllAttendanceRecords({notify=true}={}){
  const count=Object.values(state.attendance || {}).filter(day=>Object.values(day||{}).some(record=>['ontime','late','leave','absent'].includes(record?.status))).length;
  const detail=count ? `目前共有 ${count} 天出席紀錄。` : '目前沒有出席紀錄。';
  const ok=confirm(`${detail}\n\n清除所有出席紀錄會刪除過去所有日期的簽到、遲到與請假資料。\n\n建議老師於學期開始前使用。\n\n確定要清除所有出席紀錄嗎？`);
  if(!ok) return false;
  state.attendance={};
  trackAttendanceEdit({clearAll:true});
  ensureDay(selectedDate);
  renderAttendance();
  save();
  if(notify) showInfo('已清除所有出席紀錄','<p>所有日期的出席紀錄已清除。聯絡簿內容、學生名單與系統設定都已保留。</p>');
  return true;
}
function openStudent(seat){
  selectedSeat=seat;
  const student=state.students.find(st=>st.seat===seat);
  const record=state.attendance[selectedDate][seat];
  const status=Object.hasOwn(ATTENDANCE_STATUS_LABELS,record?.status) ? record.status : 'absent';
  const time=['ontime','late'].includes(status) ? record.time || '' : '';
  const stats=getStudentStats(seat);
  refs.studentTitle.textContent=`${seat}號 ${student?.name||''}`;
  refs.studentCheckinDate.dateTime=selectedDate;
  refs.studentCheckinDate.textContent=displayDate(selectedDate);
  refs.studentCheckin.className=`attendance-badge student-checkin ${status}`;
  refs.studentCheckinStatus.textContent=ATTENDANCE_STATUS_LABELS[status];
  refs.studentCheckinTime.textContent=time;
  refs.studentCheckinTime.hidden=!time;
  refs.studentDetail.querySelectorAll('[data-student-total]').forEach(total=>{
    total.textContent=stats[total.dataset.studentTotal];
  });
  refs.studentDialog.showModal();
}
function getStudentStats(seat){ const out={ontime:0,late:0,leave:0}; Object.values(state.attendance).forEach(day=>{ const r=day[seat]; if(r?.status&&out[r.status]!==undefined) out[r.status]++; }); return out; }
function studentsToText(){ return state.students.map(s=>`${s.seat},${s.name}`).join('\n'); }
function openNames(){ refs.namesInput.value=studentsToText(); refs.namesDialog.showModal(); }
function toHalfWidth(text){ return String(text||'').replace(/[０-９]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0xFEE0)).replace(/[，、]/g,','); }
function normalizeStudentName(text){ return String(text||'').replace(/[^\u3400-\u9fffA-Za-z·．・‧]/g,'').trim(); }
function rosterCells(line){
  const text=toHalfWidth(line).trim();
  if(!text) return [];
  return text.includes('\t') ? text.split('\t').map(x=>x.trim()) : text.split(/\s+/).map(x=>x.trim()).filter(Boolean);
}
function parseRosterTableRows(lines){
  const list=[];
  let unmatched=0;
  for(let i=0;i<lines.length;i++){
    const cells=rosterCells(lines[i]);
    const label=normalizeStudentName(cells[0]||'');
    if(label!=='號' && label!=='座號') continue;
    const nextCells=rosterCells(lines[i+1]||'');
    const nextLabel=normalizeStudentName(nextCells[0]||'');
    if(nextLabel!=='姓名') continue;
    const seats=cells.slice(1).map(x=>Number(x.match(/\d{1,2}/)?.[0])).filter(n=>n>=1&&n<=99);
    const names=nextCells.slice(1).map(normalizeStudentName);
    const count=Math.min(seats.length,names.length);
    for(let j=0;j<count;j++){
      if(!names[j]) continue;
      const seat=String(seats[j]).padStart(2,'0');
      if(!list.some(st=>st.seat===seat)) list.push({seat,name:names[j]});
      if(list.length>=60) break;
    }
    unmatched+=Math.abs(seats.length-names.length)+names.slice(0,seats.length).filter(name=>!name).length;
    i++;
  }
  return {list:list.slice(0,60),unmatched};
}
function parseCommaRoster(text){
  const list=[];
  toHalfWidth(text).split('\n').map(x=>x.trim()).filter(Boolean).forEach(line=>{
    const match=line.match(/^(\d{1,2})\s*[,，\t ]+\s*(.+)$/);
    if(!match) return;
    const seat=match[1].padStart(2,'0');
    const name=normalizeStudentName(match[2]) || `${Number(seat)}號`;
    if(/^\d{2}$/.test(seat)) list.push({seat,name});
  });
  return list;
}
function parseTeacherManualRoster(text){
  const raw=toHalfWidth(text).replace(/\r/g,'\n');
  const lines=raw.split('\n').map(line=>line.trim()).filter(Boolean);
  const tableRows=parseRosterTableRows(lines);
  if(tableRows.list.length) return tableRows;
  const stopWords=new Set(['號','姓名','姓','名','座號','班級','學生','導師','老師','男生','女生','共','人']);
  const seats=[];
  const names=[];
  let nameMode=false;
  for(const line of lines){
    const compact=line.replace(/\s+/g,'');
    if(/^(號|座號)\d+/.test(compact) || /^(號|座號)$/.test(compact)){ nameMode=false; }
    if(/^(姓名|姓名號|姓|名)$/.test(compact) || compact.startsWith('姓名')) nameMode=true;
    const isFooter=/班級|學生|導師|老師|共\s*\d+\s*人|\d+\s*人/.test(line);
    if(isFooter && !compact.startsWith('姓名')) continue;
    const nums=[...line.matchAll(/\d{1,2}/g)].map(m=>Number(m[0])).filter(n=>n>=1&&n<=99);
    nums.forEach(n=>{ if(!seats.includes(n)) seats.push(n); });
    const chunks=line.split(/[\s,，、|｜]+/).map(normalizeStudentName).filter(Boolean);
    chunks.forEach(chunk=>{
      if(stopWords.has(chunk) || /\d/.test(chunk) || /[班學生老師師男女共人]/.test(chunk)) return;
      if(chunk.length>=2 && chunk.length<=4 && (nameMode || seats.length)) names.push(chunk);
    });
  }
  if(!seats.length || !names.length) return {list:[],unmatched:0};
  const count=Math.min(seats.length,names.length,60);
  const list=Array.from({length:count},(_,i)=>({seat:String(seats[i]).padStart(2,'0'),name:names[i]}));
  return {list,unmatched:Math.abs(seats.length-names.length)};
}
function parseStudentRoster(text){
  const commaList=parseCommaRoster(text);
  if(commaList.length) return {list:commaList.slice(0,60),unmatched:0};
  const manual=parseTeacherManualRoster(text);
  return {list:manual.list.slice(0,60),unmatched:manual.unmatched};
}
function saveNames(){
  const parsed=parseStudentRoster(refs.namesInput.value);
  if(!parsed.list.length){ alert('名單格式錯誤，請確認是否包含座號與姓名'); return; }
  state.students=parsed.list;
  refs.namesDialog.close();
  renderAttendance();
  save();
  if(parsed.unmatched) alert(`已儲存可配對的 ${parsed.list.length} 筆名單，另有 ${parsed.unmatched} 筆座號或姓名未配對。`);
}
function showHelp(){
  showInfo('使用說明',`
    <div class="help-list">
      <section><h3>Q：如何編輯不同日期的聯絡簿？</h3><p>A：按「編輯」後可用上方日期切換，編輯區會載入所選日期的作業。可複製其他日期的作業，再切回要修改的日期貼上。輸入內容會自動儲存，也可按「儲存」完成編輯。</p></section>
      <section><h3>Q：如何調整聯絡簿與晨光時間顯示？</h3><p>A：按「格式」可切換橫書、直書，也能調整字級、行距、對齊、注音與內文字體。關閉聯絡簿、開啟晨光時間時，「格式」會顯示在晨光時間。介面標題、日期、按鈕及座號可在「系統設定」單獨更換系統文字字體，或將系統文字字級調為 80%～160%；按還原圖示可恢復 100% 大小。</p></section>
      <section><h3>Q：如何放大聯絡簿讓學生抄寫？</h3><p>A：按標題旁的「抄寫」，可勾選今天起五天內的抄寫日期。抄寫區有獨立「格式」，字體、字級、行距、注音、方向與對齊都會分開儲存。每次進入抄寫區都預設「自動符合畫面」，依空間調整大小；按字級加減可改為 12～160 px 的手動大小，超出時可捲動閱讀。格式視窗內按 Esc 只會關閉視窗；在抄寫畫面按「返回」或 Esc 可恢復完整畫面。</p></section>
      <section><h3>Q：破音字注音怎麼處理？</h3><p>A：按「編輯聯絡簿」，先反白一個中文字，再按「標注破音」，直接點候選讀音即可，例如：重 ㄔㄨㄥˊ、樂 ㄩㄝˋ。格式裡可切換「顯示國字、顯示注音、全注音」。</p></section>
      <section><h3>Q：如何設定學生名單？</h3><p>A：按「名單設定」，可貼上校務系統或教師手冊名冊，也可每行輸入「座號,姓名」。空號會自動略過。</p></section>
      <section><h3>Q：如何登記學生到校？</h3><p>A：點學生座號即可依目前時間記為準時或遲到；再次點同一位學生可改為準時、遲到、請假或未到。</p></section>
      <section><h3>Q：全班都到齊時怎麼操作？</h3><p>A：按「全班準時」並確認日期，即可把該日期的全班標記為準時。今天全班準時到齊時會播放史努比慶祝動畫，今天新增遲到時會播放小丸子提醒動畫。</p></section>
      <section><h3>Q：如何查看出席累計？</h3><p>A：按「出席累計」可看每位學生已登記的準時、遲到與請假次數。資料跨日期累計到手動清除為止。點座號或「每日紀錄」可查逐日明細。</p></section>
      <section><h3>Q：如何分享給家長？</h3><p>A：登入教師 Google 帳號後，編輯聯絡簿時按「儲存」即可同步給家長。家長頁會依實際日期顯示當天聯絡簿；例如今天先編明天，內容會預先儲存，但要到明天才會顯示在家長連結。第一次分享或需要重複複製連結時，也可在系統設定按「更新家長分享」。需要顯示座號出席狀態時，先勾選「分享學生出席」。</p></section>
      <section><h3>Q：一般分頁會避免螢幕休眠嗎？</h3><p>A：教師主畫面開著且分頁可見時，系統會自動嘗試保持螢幕喚醒；若瀏覽器不支援或 Windows 電源政策阻擋，仍需調整「螢幕與睡眠」和「螢幕保護程式」。</p></section>
      <section><h3>Q：班級名稱在哪裡設定？</h3><p>A：在「系統設定」填入班級名稱，畫面與家長分享標題會顯示為該班級的聯絡簿。</p></section>
    </div>
  `);
}
function showInfo(title,html){ refs.infoTitle.textContent=title; refs.infoContent.innerHTML=html; refs.infoDialog.showModal(); }
init();
