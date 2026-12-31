import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, Bell, BookOpen, BriefcaseBusiness,
  Building2, CalendarDays, CheckCircle2, ChevronRight, Church, CircleHelp, Clock3,
  Coins, DoorOpen, Eye, EyeOff, FileText, GraduationCap, HeartHandshake, Home,
  Image as ImageIcon, Landmark, LoaderCircle, LogOut, Menu, Radio, Search, ShieldCheck,
  Sparkles, Users, Wallet, X,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {api, clearSession, currentUser, saveSession, type User} from './api';
import {isMediaApiEnabled} from './media';
import cityHouse from './assets/city-house.svg';
import communityImage from './assets/community-gathering.svg';
import learningImage from './assets/learning-study.svg';
import sunriseImage from './assets/zion-sunrise.svg';

type Notice = {kind:'success'|'error'; text:string};
type RecordItem = {id?:string; title?:string; name?:string; description?:string; body?:string; status?:string};
type Page = 'Overview'|'Visitor Class'|'City Gate'|'White House'|'26 Estates'|'Schools'|
  'Examinations'|'Results'|'My Coins'|'Housing'|'City Bank'|'Business World'|'Broadcast'|
  'Support'|'Community'|'Notifications'|'Profile'|'Admin'|'Manage images';
type AuthMode = 'login'|'register'|'forgot'|'reset';

const estates = [
  'Matthew','Mark','Luke','John','Acts','Romans','1 Corinthians','2 Corinthians','Galatians',
  'Ephesians','Philippians','Colossians','1 Thessalonians','2 Thessalonians','1 Timothy',
  '2 Timothy','Titus','Philemon','Hebrews','James','1 Peter','2 Peter','1 John','2 John',
  '3 John','Jude',
];
const levels = [
  ['Visionary','6 years'],['High School','6 years'],['University','5 years'],['Missionary','10 years'],
  ['Chancellor','10 years'],['Shepherd','10 years'],['Master','10 years'],['Doctor','10 years'],
  ['Professor','10 years'],['Witness','10 years'],
];
const navigation:{label:Page; icon:LucideIcon; group:string}[] = [
  {label:'Overview',icon:Home,group:'YOUR CITY'},
  {label:'Visitor Class',icon:BookOpen,group:'LEARN'},
  {label:'City Gate',icon:DoorOpen,group:'LEARN'},
  {label:'White House',icon:Church,group:'LEARN'},
  {label:'26 Estates',icon:Building2,group:'LEARN'},
  {label:'Schools',icon:GraduationCap,group:'LEARN'},
  {label:'Examinations',icon:FileText,group:'LEARN'},
  {label:'Results',icon:Activity,group:'LEARN'},
  {label:'My Coins',icon:Coins,group:'YOUR CITY'},
  {label:'Housing',icon:Home,group:'YOUR CITY'},
  {label:'City Bank',icon:Landmark,group:'YOUR CITY'},
  {label:'Business World',icon:BriefcaseBusiness,group:'YOUR CITY'},
  {label:'Broadcast',icon:Radio,group:'CONNECT'},
  {label:'Community',icon:Users,group:'CONNECT'},
  {label:'Support',icon:HeartHandshake,group:'CONNECT'},
  {label:'Notifications',icon:Bell,group:'CONNECT'},
];
const pageIntro:Partial<Record<Page,string>> = {
  Overview:'A place to learn, grow and connect with the Mount Zion City community.',
  'Visitor Class':'Daily teaching, reading notes and learning progress.',
  'City Gate':'Choose a pathway and explore the city learning community.',
  'White House':'Daily teaching, family learning and the 26 channels.',
  '26 Estates':'Explore the estates and find your place in the city.',
  Schools:'Explore the ten learning levels described in the city plan.',
  Examinations:'Review learning assessments and examination information.',
  Results:'Your examination results and learning milestones.',
  'My Coins':'Your King Revelation’s Coins and wallet information.',
  Housing:'Explore housing and submit tenant or landlord enquiries.',
  'City Bank':'View account information and submit a city bank enquiry.',
  'Business World':'Discover local businesses and share a business plan.',
  Broadcast:'Watch and follow city teaching broadcasts.',
  Support:'Contact the Support White House.',
  Community:'Connect with other members of the Mount Zion City community.',
  Notifications:'Important updates from your Mount Zion City community.',
  Profile:'Your Mount Zion City account details and settings.',
  Admin:'Manage learning content and city activity.',
  'Manage images':'Manage the images shown throughout Mount Zion City.',
};
const pageMedia:Partial<Record<Page,{src:string;alt:string;eyebrow:string}>> = {
  'Visitor Class':{src:learningImage,alt:'Open book on a study table',eyebrow:'A PLACE TO LEARN'},
  'City Gate':{src:sunriseImage,alt:'Golden sunrise over Mount Zion',eyebrow:'FIND YOUR PATH'},
  'White House':{src:cityHouse,alt:'Welcoming city home beneath a warm sky',eyebrow:'GROW TOGETHER'},
  '26 Estates':{src:cityHouse,alt:'A welcoming home in the city',eyebrow:'26 COMMUNITIES'},
  Schools:{src:learningImage,alt:'Open book ready for learning',eyebrow:'LEARNING PATHWAYS'},
  Broadcast:{src:sunriseImage,alt:'Soft light over a mountain landscape',eyebrow:'TEACHING & REFLECTION'},
  Community:{src:communityImage,alt:'A welcoming community gathered together',eyebrow:'BELONG & CONNECT'},
  Support:{src:communityImage,alt:'People gathering in a supportive community',eyebrow:'HERE TO HELP'},
};
const endpointByPage:Partial<Record<Page,string>> = {
  'Visitor Class':'/lessons',Broadcast:'/broadcasts',Community:'/community',
  '26 Estates':'/estates',Schools:'/courses',Housing:'/housing',
  'Business World':'/businesses',Support:'/support','City Bank':'/bank',
  'White House':'/white-house','My Coins':'/coins','City Gate':'/applications',
};

function recordItems(result:unknown):RecordItem[] {
  if(Array.isArray(result)) return result.filter((item):item is RecordItem=>Boolean(item)&&typeof item==='object');
  if(!result||typeof result!=='object') return [];
  const response=result as Record<string,unknown>;
  const records=response.items??response.records??response.lessons;
  return Array.isArray(records)
    ? records.filter((item):item is RecordItem=>Boolean(item)&&typeof item==='object')
    : [];
}

export default function App(){
  const [user,setUser]=useState<User|null>(()=>currentUser());
  const [page,setPage]=useState<Page>('Overview');
  const [auth,setAuth]=useState<AuthMode|null>(()=>user?null:'login');
  const [mobile,setMobile]=useState(false);
  const [notice,setNotice]=useState<Notice|null>(null);
  const [search,setSearch]=useState('');
  const [data,setData]=useState<RecordItem[]>([]);
  const [loading,setLoading]=useState(false);
  const [content,setContent]=useState({title:'',description:''});
  const [selectedEstate,setSelectedEstate]=useState('Matthew');
  const [splash,setSplash]=useState(true);
  const noticeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const isAdmin=user?.role==='MAIN_ADMIN'||user?.role==='ADMIN';
  const initials=(user?.name||'MZ').split(' ').map(part=>part[0]).slice(0,2).join('').toUpperCase();

  const show=useCallback((text:string,kind:Notice['kind']='success')=>{
    if(noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice({text,kind});
    noticeTimer.current=setTimeout(()=>setNotice(null),4200);
  },[]);

  useEffect(()=>{
    const timer=setTimeout(()=>setSplash(false),1050);
    return ()=>clearTimeout(timer);
  },[]);
  useEffect(()=>()=>{if(noticeTimer.current)clearTimeout(noticeTimer.current)},[]);
  useEffect(()=>{window.scrollTo({top:0,left:0,behavior:'instant' as ScrollBehavior})},[page]);

  useEffect(()=>{
    const endpoint=endpointByPage[page];
    if(!user||!endpoint){setData([]);setLoading(false);return;}
    const controller=new AbortController();
    setData([]);
    setLoading(true);
    api<unknown>(endpoint,{signal:controller.signal})
      .then(result=>setData(recordItems(result)))
      .catch(error=>{
        if(!controller.signal.aborted) show(error instanceof Error?error.message:'Unable to load this section.','error');
      })
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
    return ()=>controller.abort();
  },[page,user,show]);

  const filtered=useMemo(()=>{
    const query=search.trim().toLocaleLowerCase();
    return query?data.filter(item=>JSON.stringify(item).toLocaleLowerCase().includes(query)):data;
  },[data,search]);

  function navigate(next:Page){
    if((next==='Admin'||next==='Manage images')&&!isAdmin){
      show('Administrator access is required for this area.','error');
      return;
    }
    setPage(next);
    setSearch('');
    setMobile(false);
  }
  function logout(){clearSession();setUser(null);setPage('Overview');show('You have signed out.')}

  async function createRecord(type:string){
    if(!user){show('Sign in to submit this request.','error');setAuth('login');return;}
    if(!content.title.trim()){show('Please add a title before publishing.','error');return;}
    try{
      await api(`/${type}`,{method:'POST',body:JSON.stringify(content)});
      setContent({title:'',description:''});
      show('Your submission was received.');
      const endpoint=endpointByPage[page];
      if(endpoint){
        const result=await api<unknown>(endpoint);
        setData(recordItems(result));
      }
    }catch(error){show(error instanceof Error?error.message:'Unable to submit this item.','error')}
  }

  if(splash) return <SplashScreen/>;
  if(auth) return <AuthScreen initialMode={auth} onClose={()=>setAuth(null)} onAuthenticated={nextUser=>{
    setUser(nextUser);setAuth(null);show('Welcome to Mount Zion City.');
  }} show={show}/>;

  const activePage=page==='Admin'||page==='Manage images'?page:'';
  const groups=[...new Set(navigation.map(item=>item.group))];
  const media=pageMedia[page];

  return <div className="app-shell">
    <aside className={`sidebar ${mobile?'open':''}`} aria-label="Main navigation">
      <Brand onHome={()=>navigate('Overview')} closeButton={<button className="icon-btn close-nav" aria-label="Close menu" onClick={()=>setMobile(false)}><X size={20}/></button>}/>
      <div className="sidebar-scroll">
        {groups.map(group=><section className="nav-group" key={group}>
          <div className="side-label">{group}</div>
          {navigation.filter(item=>item.group===group).map(({label,icon:Icon})=>
            <button type="button" key={label} className={`nav-item ${page===label?'active':''}`} aria-current={page===label?'page':undefined} onClick={()=>navigate(label)}>
              <Icon size={19} strokeWidth={1.8}/><span>{label}</span>{page===label&&<span className="nav-dot"/>}
            </button>
          )}
        </section>)}
        {isAdmin&&<section className="nav-group">
          <div className="side-label">MANAGEMENT</div>
          <button type="button" className={`nav-item ${activePage==='Admin'?'active':''}`} onClick={()=>navigate('Admin')}><ShieldCheck size={19}/><span>Admin dashboard</span></button>
          <button type="button" className={`nav-item ${activePage==='Manage images'?'active':''}`} onClick={()=>navigate('Manage images')}><ImageIcon size={19}/><span>Image library</span></button>
        </section>}
      </div>
      <div className="sidebar-bottom">
        <div className="verse-mini"><span>“The Lamb standing on Mount Zion”</span><small>Revelation 14:1</small></div>
        {user?<button type="button" className="nav-item logout" onClick={logout}><LogOut size={19}/><span>Sign out</span></button>
          :<button type="button" className="nav-item signin-shortcut" onClick={()=>setAuth('login')}><ShieldCheck size={19}/><span>Sign in</span><ArrowUpRight size={15}/></button>}
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="topbar-leading">
          <button type="button" className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={mobile} onClick={()=>setMobile(!mobile)}><Menu size={22}/></button>
          <Brand compact onHome={()=>navigate('Overview')}/>
          <div className="crumb"><ChevronRight size={15}/><span>{page}</span></div>
        </div>
        <div className="top-actions">
          <label className="searchbox"><Search size={17}/><input aria-label="Search this page" placeholder="Search this page" value={search} onChange={event=>setSearch(event.target.value)}/></label>
          <button type="button" className="icon-btn notification-action" aria-label="Notifications" onClick={()=>navigate('Notifications')}><Bell size={19}/></button>
          {user?<button type="button" className="avatar" aria-label="Open profile" onClick={()=>navigate('Profile')}>{initials}</button>
            :<button type="button" className="top-signin" onClick={()=>setAuth('login')}>Sign in <ArrowUpRight size={16}/></button>}
        </div>
      </header>

      <div className="content-scroll" key={page}>
        <div className="content">
          <PageHeading page={page} userName={user?.name} description={pageIntro[page]}/>
          {page==='Overview'&&<HomePage navigate={navigate}/>}
          {page==='Visitor Class'&&<LearningPage records={filtered} loading={loading} admin={isAdmin} content={content} setContent={setContent} onSubmit={()=>createRecord('lessons')}/>}
          {page==='City Gate'&&<CityGatePage navigate={navigate} show={show}/>}
          {page==='White House'&&<ModulePage page={page} records={filtered} loading={loading} admin={isAdmin} content={content} setContent={setContent} onSubmit={()=>createRecord('white-house')}/>}
          {page==='26 Estates'&&<EstatesPage selected={selectedEstate} setSelected={setSelectedEstate} onJoin={()=>user?show('Your estate request is ready for the city team.'):setAuth('login')}/>}
          {page==='Schools'&&<SchoolsPage navigate={navigate}/>}
          {page==='Examinations'&&<InfoPage icon={FileText} title="Examinations" image={learningImage} description="Examination scheduling and question sets will appear here when the assessment service is connected." action="Explore Visitor Class" onAction={()=>navigate('Visitor Class')}/>}
          {page==='Results'&&<InfoPage icon={Activity} title="Your results" image={learningImage} description={user?'Your completed examinations and learning milestones will appear here when results are available.':'Sign in to view your learning record.'} action={user?'Explore learning':'Sign in'} onAction={()=>user?navigate('Visitor Class'):setAuth('login')}/>}
          {page==='My Coins'&&<WalletPage records={filtered} loading={loading}/>}
          {['Housing','City Bank','Business World','Broadcast','Support','Community','White House'].includes(page)&&page!=='White House'&&
            <ModulePage page={page} records={filtered} loading={loading} admin={isAdmin} content={content} setContent={setContent} onSubmit={()=>createRecord(({Housing:'housing','City Bank':'bank','Business World':'businesses',Broadcast:'broadcasts',Support:'support',Community:'community'} as Record<string,string>)[page])}/>}
          {page==='Notifications'&&<NotificationsPage user={user} onSignIn={()=>setAuth('login')}/>}
          {page==='Profile'&&<ProfilePage user={user} onSignIn={()=>setAuth('login')} onSignUp={()=>setAuth('register')} onSignOut={logout}/>}
          {page==='Admin'&&isAdmin&&<AdminPage navigate={navigate}/>}
          {page==='Manage images'&&isAdmin&&<MediaManagementPage/>}
          <footer className="app-footer"><span>© {new Date().getFullYear()} Mount Zion City</span><span>Revelation 14:1–5 <i/> Learn · Grow · Connect</span></footer>
        </div>
      </div>
    </main>

    <nav className="mobile-bottom-nav" aria-label="Primary navigation">
      <BottomNavButton label="Home" icon={Home} active={page==='Overview'} onClick={()=>navigate('Overview')}/>
      <BottomNavButton label="Learn" icon={BookOpen} active={['Visitor Class','City Gate','White House','26 Estates','Schools','Examinations','Results'].includes(page)} onClick={()=>navigate('Visitor Class')}/>
      <BottomNavButton label="Community" icon={Users} active={page==='Community'} onClick={()=>navigate('Community')}/>
      <BottomNavButton label="Broadcast" icon={Radio} active={page==='Broadcast'} onClick={()=>navigate('Broadcast')}/>
      <BottomNavButton label="Profile" icon={Users} active={page==='Profile'} onClick={()=>navigate('Profile')}/>
    </nav>
    {mobile&&<button type="button" className="scrim" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    {notice&&<div className={`toast ${notice.kind}`} role={notice.kind==='error'?'alert':'status'}><span className="toast-icon">{notice.kind==='success'?<CheckCircle2 size={19}/>:<CircleHelp size={19}/>}</span><span>{notice.text}</span><button type="button" aria-label="Dismiss message" onClick={()=>setNotice(null)}><X size={17}/></button></div>}
  </div>;
}

function Brand({compact=false,onHome,closeButton}:{compact?:boolean;onHome:()=>void;closeButton?:ReactNode}){
  return <div className={`brand ${compact?'compact':''}`}>
    <button type="button" className="brand-lockup" aria-label="Mount Zion City home" onClick={onHome}>
      <span className="brand-mark">MZ</span><span className="brand-name"><b>MOUNT ZION</b><small>CITY · THE LAMB &amp; 144,000</small></span>
    </button>{closeButton}
  </div>;
}

function SplashScreen(){
  return <main className="splash-screen"><div className="splash-orbit"><div className="splash-mark">MZ</div></div><p className="splash-title">MOUNT ZION CITY</p><p className="splash-subtitle">THE LAMB AND HIS 144,000</p><div className="splash-loader" role="status" aria-label="Loading Mount Zion City"><span/></div></main>;
}

function PageHeading({page,userName,description}:{page:Page;userName?:string;description?:string}){
  const title=page==='Overview'?`Welcome${userName?`, ${userName.split(' ')[0]}`:''}`:page;
  return <div className="page-heading"><div><span className="eyebrow">{page==='Overview'?'WELCOME TO OUR FAMILY COVENANT':page==='Manage images'?'ADMIN WORKSPACE':'MOUNT ZION CITY'}</span><h1>{title}</h1><p>{description||'Your Mount Zion City experience.'}</p></div><div className="date-chip"><CalendarDays size={17}/><span>Your city space</span></div></div>;
}

function HomePage({navigate}:{navigate:(page:Page)=>void}){
  return <>
    <section className="hero">
      <img className="hero-image" src={sunriseImage} alt="Sunrise above the mountains of Mount Zion" fetchPriority="high"/>
      <div className="hero-overlay"/>
      <div className="hero-copy"><span className="hero-tag"><Sparkles size={15}/> THE LAMB AND HIS 144,000</span><h2>Grow in the Word.<br/><em>Walk in understanding.</em></h2><p>A place to learn, reflect and grow with the Mount Zion City community.</p><button type="button" className="button button-gold" onClick={()=>navigate('Visitor Class')}>Explore Visitor Class <ArrowRight size={17}/></button></div>
      <div className="hero-caption">REVELATION <b>14:1–5</b></div>
    </section>
    <section className="section-block"><SectionTitle title="Your city at a glance" subtitle="A thoughtful place to continue your journey."/><div className="stats-grid">
      <Stat icon={BookOpen} label="Learning pathway" value="Visitor Class" note="Daily learning"/>
      <Stat icon={Building2} label="City estates" value="26" note="Find your place"/>
      <Stat icon={GraduationCap} label="Learning levels" value="10" note="A path to explore"/>
      <Stat icon={Coins} label="Coin types" value="4" note="City information"/>
    </div></section>
    <section className="section-block"><SectionTitle title="Explore the city" subtitle="Choose a space to discover."/><div className="feature-grid">
      {navigation.slice(1,15).map(({label,icon:Icon},index)=><button type="button" className="feature-card" key={label} onClick={()=>navigate(label)}>
        <span className={`feature-icon tone-${index%4}`}><Icon size={21}/></span><b>{label}</b><p>{pageIntro[label]}</p><ArrowUpRight className="card-arrow" size={18}/>
      </button>)}
    </div></section>
  </>;
}

function SectionTitle({title,subtitle,action}:{title:string;subtitle?:string;action?:ReactNode}){
  return <div className="section-heading"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>;
}

function Stat({icon:Icon,label,value,note}:{icon:LucideIcon;label:string;value:string;note:string}){
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={19}/></span></div><strong>{value}</strong><small>{note}</small></article>;
}

function PageBanner({page,title,description}:{page:Page;title:string;description:string}){
  const media=pageMedia[page]||{src:learningImage,alt:'A book open for learning',eyebrow:'MOUNT ZION CITY'};
  return <section className="page-banner"><img src={media.src} alt={media.alt} loading="lazy"/><div className="page-banner-shade"/><div className="page-banner-copy"><span>{media.eyebrow}</span><h2>{title}</h2><p>{description}</p></div></section>;
}

function LearningPage({records,loading,admin,content,setContent,onSubmit}:{records:RecordItem[];loading:boolean;admin:boolean;content:{title:string;description:string};setContent:(value:{title:string;description:string})=>void;onSubmit:()=>void}){
  return <><PageBanner page="Visitor Class" title="The Lamb and His 144,000" description="Daily teaching, notes and a welcoming path into the learning community."/>
    <div className="content-columns"><section><SectionTitle title="Learning library" subtitle="Lessons published by your teaching team."/><RecordList items={records} loading={loading} empty="No lessons have been published yet."/><AdminComposer admin={admin} value={content} setValue={setContent} onSubmit={onSubmit} label="Publish a lesson"/></section><aside className="side-info-card"><span className="info-icon"><BookOpen size={22}/></span><span className="eyebrow">DAILY LEARNING</span><h3>A little learning each day</h3><p>Explore the teaching library and return as new lessons are shared.</p><div className="info-meta"><Clock3 size={16}/> Study at your own pace</div></aside></div>
  </>;
}

function CityGatePage({navigate,show}:{navigate:(page:Page)=>void;show:(message:string,kind?:Notice['kind'])=>void}){
  const pathways=[
    {title:'Free key',text:'Explore city learning resources and discover what interests you.',icon:BookOpen},
    {title:'Sermon only',text:'A listening-focused pathway for people who prefer spoken teaching.',icon:Radio},
    {title:'Start exploring',text:'Begin with the Visitor Class and explore Christian teaching.',icon:HeartHandshake},
    {title:'Apply to study',text:'Review the learning pathway and application requirements.',icon:GraduationCap},
  ];
  return <><PageBanner page="City Gate" title="Choose your pathway" description="A welcoming first step into the Mount Zion City learning community."/><div className="path-grid">
    {pathways.map(({title,text,icon:Icon},index)=><article className="path-card" key={title}><span className="path-number">{String(index+1).padStart(2,'0')}</span><span className="path-icon"><Icon size={22}/></span><h3>{title}</h3><p>{text}</p><button type="button" className="text-button" onClick={()=>index===2?navigate('Visitor Class'):show('Applications will be available when account access is connected.')}>Explore pathway <ArrowUpRight size={16}/></button></article>)}
  </div></>;
}

function EstatesPage({selected,setSelected,onJoin}:{selected:string;setSelected:(name:string)=>void;onJoin:()=>void}){
  return <><PageBanner page="26 Estates" title="Find your place in the city" description="Explore the 26 estates named after books of the New Testament."/><div className="estate-grid">
    {estates.map((estate,index)=><button type="button" className={`estate-card ${selected===estate?'chosen':''}`} key={estate} aria-pressed={selected===estate} onClick={()=>setSelected(estate)}><span className="estate-number">{String(index+1).padStart(2,'0')}</span><b>{estate}</b><small>Estate</small></button>)}
  </div><section className="selected-estate"><div><span className="eyebrow">YOUR SELECTION</span><h2>{selected} Estate</h2><p>Estate supervisor details and activities will appear here when shared by the city team.</p></div><button type="button" className="button button-primary" onClick={onJoin}>Request to join <ArrowUpRight size={17}/></button></section></>;
}

function SchoolsPage({navigate}:{navigate:(page:Page)=>void}){
  return <><PageBanner page="Schools" title="A path for every season" description="Explore ten learning levels described in the Mount Zion City plan."/><div className="levels-grid">
    {levels.map(([name,duration],index)=><button type="button" className="level-card" key={name} onClick={()=>navigate('Examinations')}><span className="level-badge">{String(index+1).padStart(2,'0')}</span><span className="level-text"><b>{name}</b><small>Learning level {index+1}</small></span><span className="level-duration">{duration}</span><ChevronRight size={18}/></button>)}
  </div></>;
}

function WalletPage({records,loading}:{records:RecordItem[];loading:boolean}){
  const coins=[['White','Holy living and yearly examination'],['Golden','Word knowledge'],['Silver','Revelation knowledge'],['Blue','Supporting material distribution']];
  return <><div className="wallet-overview"><div className="wallet-copy"><span className="eyebrow">YOUR CITY WALLET</span><h2>King Revelation’s Coins</h2><p>Coin balances and transactions appear here when account activity is enabled.</p></div><div className="wallet-icon"><Wallet size={30}/></div></div>
    <div className="coin-grid">{coins.map(([name,description],index)=><article className={`coin-card coin-${index}`} key={name}><span className="coin-symbol">{name[0]}</span><b>{name} Coin</b><p>{description}</p><small>Balance unavailable</small></article>)}</div><SectionTitle title="Recent activity" subtitle="Your wallet history will appear here."/><RecordList items={records} loading={loading} empty="No coin transactions are available yet."/></>;
}

function ModulePage({page,records,loading,admin,content,setContent,onSubmit}:{page:Page;records:RecordItem[];loading:boolean;admin:boolean;content:{title:string;description:string};setContent:(value:{title:string;description:string})=>void;onSubmit:()=>void}){
  const details:Partial<Record<Page,{heading:string;description:string;icon:LucideIcon;empty:string}>>={
    'White House':{heading:'The White House family',description:'Daily teaching, White House Class and 26 channels.',icon:Church,empty:'No White House updates are available yet.'},
    Housing:{heading:'City Housing',description:'Explore tenant and landlord information and housing requests.',icon:Home,empty:'No housing information is available yet.'},
    'City Bank':{heading:'Mount Zion City Bank',description:'View account information and send an enquiry. This is not a deposit-taking or lending service.',icon:Landmark,empty:'No city bank records are available yet.'},
    'Business World':{heading:'Business World',description:'Discover local businesses and share a business plan for review.',icon:BriefcaseBusiness,empty:'No business listings are available yet.'},
    Broadcast:{heading:'Teaching & broadcast',description:'Follow published teaching and spoken-word broadcasts.',icon:Radio,empty:'No broadcasts have been published yet.'},
    Support:{heading:'Support White House',description:'Find support information or send an enquiry to the city team.',icon:HeartHandshake,empty:'No support updates are available yet.'},
    Community:{heading:'A community that grows together',description:'Share learning reflections and connect respectfully with members.',icon:Users,empty:'Community posts will appear here when available.'},
  };
  const detail=details[page]||details['White House']!;
  const Icon=detail.icon;
  return <><PageBanner page={page} title={detail.heading} description={detail.description}/><div className="module-summary"><span className="module-icon"><Icon size={24}/></span><div><span className="eyebrow">MOUNT ZION CITY</span><h2>{page}</h2><p>{pageIntro[page]}</p></div></div><RecordList items={records} loading={loading} empty={detail.empty}/><AdminComposer admin={admin} value={content} setValue={setContent} onSubmit={onSubmit} label={`Add ${page} content`}/></>;
}

function InfoPage({icon:Icon,title,image,description,action,onAction}:{icon:LucideIcon;title:string;image:string;description:string;action:string;onAction:()=>void}){
  return <section className="info-page-card"><img src={image} alt="" loading="lazy"/><div className="info-page-copy"><span className="info-icon"><Icon size={23}/></span><span className="eyebrow">MOUNT ZION CITY</span><h2>{title}</h2><p>{description}</p><button type="button" className="button button-primary" onClick={onAction}>{action}<ArrowRight size={17}/></button></div></section>;
}

function NotificationsPage({user,onSignIn}:{user:User|null;onSignIn:()=>void}){
  return <div className="empty-panel"><span className="empty-icon"><Bell size={25}/></span><h2>{user?'You’re all caught up':'Sign in for your updates'}</h2><p>{user?'Important community notices and account updates will appear here.':'Sign in when you are ready to see notifications linked to your account.'}</p>{!user&&<button type="button" className="button button-primary" onClick={onSignIn}>Sign in <ArrowRight size={17}/></button>}</div>;
}

function ProfilePage({user,onSignIn,onSignUp,onSignOut}:{user:User|null;onSignIn:()=>void;onSignUp:()=>void;onSignOut:()=>void}){
  if(!user)return <section className="profile-guest"><div className="profile-avatar large">MZ</div><span className="eyebrow">YOUR CITY ACCOUNT</span><h2>Make this space your own</h2><p>Sign in to see your profile, or create an account to join the community.</p><div className="profile-actions"><button type="button" className="button button-primary" onClick={onSignIn}>Sign in <ArrowRight size={17}/></button><button type="button" className="button button-light" onClick={onSignUp}>Create account</button></div></section>;
  return <section className="profile-card"><div className="profile-avatar large">{user.name.split(' ').map(name=>name[0]).slice(0,2).join('').toUpperCase()}</div><span className="eyebrow">YOUR CITY ACCOUNT</span><h2>{user.name}</h2><p>{user.email}</p><div className="profile-details"><ProfileDetail label="Country" value={user.country||'Not added'}/><ProfileDetail label="City" value={user.city||'Not added'}/><ProfileDetail label="Estate" value={user.estate||'Not selected'}/><ProfileDetail label="Account role" value={user.role}/></div><button type="button" className="button button-light" onClick={onSignOut}><LogOut size={17}/> Sign out</button></section>;
}

function ProfileDetail({label,value}:{label:string;value:string}){return <div><span>{label}</span><b>{value}</b></div>}

function AdminPage({navigate}:{navigate:(page:Page)=>void}){
  const tools:{title:string;description:string;icon:LucideIcon;page:Page}[]=[
    {title:'Learning content',description:'Lessons, teaching notes and broadcasts.',icon:BookOpen,page:'Visitor Class'},
    {title:'Estates & schools',description:'Estate information and learning pathways.',icon:Building2,page:'26 Estates'},
    {title:'Image library',description:'Review image management connection status.',icon:ImageIcon,page:'Manage images'},
    {title:'Community & support',description:'Community, support and city updates.',icon:Users,page:'Community'},
  ];
  return <><div className="admin-welcome"><div><span className="eyebrow">ADMIN WORKSPACE</span><h2>City management</h2><p>Choose a section to review or publish approved content.</p></div><span className="admin-shield"><ShieldCheck size={25}/></span></div><div className="stats-grid admin-stats"><Stat icon={Users} label="Members" value="Directory" note="Member tools depend on API support"/><Stat icon={BookOpen} label="Learning content" value="Publish" note="Lessons and broadcasts"/><Stat icon={ShieldCheck} label="Access" value="Protected" note="Role-based permissions"/><Stat icon={Bell} label="Activity" value="Review" note="Activity tools depend on API support"/></div><SectionTitle title="Management tools" subtitle="Tools are permission-checked by the backend."/><div className="admin-tools">
    {tools.map(({title,description,icon:Icon,page:target})=><button type="button" className="admin-tool" key={title} onClick={()=>navigate(target)}><span className="tool-icon"><Icon size={22}/></span><span><b>{title}</b><small>{description}</small></span><ChevronRight size={18}/></button>)}
  </div><div className="admin-note"><ShieldCheck size={18}/><p>Account, examination, report and video management features will appear when supported by the existing backend API.</p></div></>;
}

function MediaManagementPage(){
  return <><div className="media-intro"><span className="media-intro-icon"><ImageIcon size={24}/></span><div><span className="eyebrow">ADMIN IMAGE LIBRARY</span><h2>Images across your city</h2><p>Manage the photography used on the home, learning and welcome screens.</p></div></div>
    <section className={`media-status ${isMediaApiEnabled?'connected':'unavailable'}`} role="status">
      <span className="status-icon">{isMediaApiEnabled?<CheckCircle2 size={21}/>:<CircleHelp size={21}/>}</span>
      <div><b>{isMediaApiEnabled?'Media API is configured':'Image management is not connected yet'}</b><p>{isMediaApiEnabled?'The API is enabled, but its response contract has not been supplied. Gallery fields and multipart upload details remain intentionally unmapped.':'Connect the Railway media API and provide its response and multipart field contract to enable uploads, previews, replacement and deletion.'}</p></div>
    </section>
    <div className="media-endpoints"><span className="eyebrow">PREPARED REST SERVICE</span><div><code>GET /media</code><span>List uploaded images</span></div><div><code>POST /media</code><span>Upload image (multipart/form-data)</span></div><div><code>GET /media/:id</code><span>Retrieve an image record</span></div><div><code>DELETE /media/:id</code><span>Remove image and record where supported</span></div></div>
    <div className="media-empty"><ImageIcon size={28}/><b>{isMediaApiEnabled?'Gallery field mapping is pending':'Your image library will appear here'}</b><span>No upload or delete action is enabled before the actual Railway media contract is confirmed.</span></div>
  </>;
}

function RecordList({items,loading,empty}:{items:RecordItem[];loading:boolean;empty:string}){
  if(loading)return <div className="record-list" aria-label="Loading content">{[1,2,3].map(item=><div className="skeleton-row" key={item}><span/><span><i/><i/></span></div>)}</div>;
  return <div className="record-list">{items.length?items.map((item,index)=><article className="record-row" key={item.id||item.title||`${item.name}-${index}`}><span className="record-symbol"><BookOpen size={19}/></span><div><b>{item.title||item.name||'Untitled item'}</b><p>{item.description||item.body||item.status||'Open this item to learn more.'}</p></div><ChevronRight size={19}/></article>):<div className="empty-state"><span className="empty-icon"><BookOpen size={24}/></span><b>{empty}</b><small>New content will appear here when published.</small></div>}</div>;
}

function AdminComposer({admin,value,setValue,onSubmit,label}:{admin:boolean;value:{title:string;description:string};setValue:(value:{title:string;description:string})=>void;onSubmit:()=>void;label:string}){
  if(!admin)return null;
  return <form className="composer" onSubmit={event=>{event.preventDefault();onSubmit()}}><span className="eyebrow">ADMIN WORKSPACE</span><h3>{label}</h3><label>Title<input required value={value.title} onChange={event=>setValue({...value,title:event.target.value})} placeholder="Enter a clear title"/></label><label>Description<textarea value={value.description} onChange={event=>setValue({...value,description:event.target.value})} placeholder="Add a short description or teaching note"/></label><button type="submit" className="button button-primary">Publish content <ArrowUpRight size={17}/></button></form>;
}

function BottomNavButton({label,icon:Icon,active,onClick}:{label:string;icon:LucideIcon;active:boolean;onClick:()=>void}){
  return <button type="button" className={`bottom-nav-item ${active?'active':''}`} aria-current={active?'page':undefined} onClick={onClick}><span className="bottom-nav-icon"><Icon size={21} strokeWidth={active?2.4:1.8}/></span><span>{label}</span></button>;
}

type AuthScreenProps={initialMode:AuthMode;onClose:()=>void;onAuthenticated:(user:User)=>void;show:(message:string,kind?:Notice['kind'])=>void};
function AuthScreen({initialMode,onClose,onAuthenticated,show}:AuthScreenProps){
  const [mode,setMode]=useState<AuthMode>(initialMode);
  const [name,setName]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');
  const [country,setCountry]=useState('');const [city,setCity]=useState('');const [gender,setGender]=useState('');const [age,setAge]=useState('');const [estate,setEstate]=useState('Matthew');
  const [accepted,setAccepted]=useState(false);const [remember,setRemember]=useState(true);const [showPassword,setShowPassword]=useState(false);
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');const [resetToken,setResetToken]=useState('');
  const changeMode=(next:AuthMode)=>{setMode(next);setError('');setMessage('')};
  async function submit(event:FormEvent){
    event.preventDefault();setError('');setMessage('');
    if((mode==='register'||mode==='reset')&&password!==confirm){setError('Your passwords do not match.');return;}
    if(mode==='register'&&!accepted){setError('Please accept the terms before creating your account.');return;}
    setBusy(true);
    try{
      if(mode==='forgot'){const result=await api<{message?:string}>('/auth/forgot-password',{method:'POST',body:JSON.stringify({email})});setMessage(result.message||'If an account exists, password reset instructions will be sent to its email address.');return;}
      if(mode==='reset'){const result=await api<{message?:string}>('/auth/reset-password',{method:'POST',body:JSON.stringify({token:resetToken,password})});changeMode('login');setMessage(result.message||'Password updated. You can now sign in.');setPassword('');setConfirm('');return;}
      const body=mode==='register'?{name,email,password,country,city,gender,age:Number(age),estate}:{email,password};
      const result=await api<{token:string;user:User}>(mode==='register'?'/auth/register':'/auth/login',{method:'POST',body:JSON.stringify(body)});
      saveSession(result.token,result.user,remember);onAuthenticated(result.user);
    }catch(caught){const text=caught instanceof Error?caught.message:'Something went wrong. Please try again.';setError(text);show(text,'error')}
    finally{setBusy(false)}
  }
  const heading=mode==='login'?['WELCOME BACK','Sign in to your city','Enter your details to continue.']:mode==='register'?['JOIN THE COMMUNITY','Create your account','Complete the details below to join Mount Zion City.']:mode==='forgot'?['ACCOUNT RECOVERY','Forgot password?','Enter your account email for password reset instructions.']:['SET A NEW PASSWORD','Reset password','Enter the reset token from your email and choose a new password.'];
  return <main className="auth-page">
    <div className="auth-shell">
      <section className="auth-visual">
        <img src={sunriseImage} alt="" className="auth-visual-image"/>
        <div className="auth-visual-shade"/>
        <Brand onHome={onClose}/>
        <div className="auth-visual-copy"><span className="auth-kicker">WELCOME TO THE CITY</span><h1>Grow in the Word.<br/><em>Walk in understanding.</em></h1><p>A place for learning, fellowship and growing together in the Word.</p><div className="auth-scripture">“And I looked, and, lo, a Lamb stood on the mount Sion...”<b>Revelation 14:1</b></div></div>
        <div className="auth-visual-footer">A GLOBAL CHRISTIAN LEARNING COMMUNITY</div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel-top"><div className="auth-mini-brand"><span className="auth-logo">MZ</span><span>MOUNT ZION CITY</span></div><button type="button" className="button button-light auth-back-home" onClick={onClose}><ArrowLeft size={16}/> Back to app</button></div>
        {(mode==='login'||mode==='register')&&<><div className="auth-heading"><span className="eyebrow">{heading[0]}</span><h2>{heading[1]}</h2><p>{heading[2]}</p></div><div className="auth-tabs" role="tablist" aria-label="Account access"><button type="button" role="tab" aria-selected={mode==='login'} className={mode==='login'?'selected':''} onClick={()=>changeMode('login')}>Login</button><button type="button" role="tab" aria-selected={mode==='register'} className={mode==='register'?'selected':''} onClick={()=>changeMode('register')}>Sign Up</button></div></>}
        {(mode==='forgot'||mode==='reset')&&<div className="auth-heading"><button type="button" className="auth-back" onClick={()=>changeMode('login')}><ArrowLeft size={16}/> Back to login</button><span className="eyebrow">{heading[0]}</span><h2>{heading[1]}</h2><p>{heading[2]}</p></div>}
        <form className="auth-form" onSubmit={submit}>
          {mode==='register'&&<label>Full name<input autoComplete="name" required value={name} onChange={event=>setName(event.target.value)} placeholder="Enter your full name"/></label>}
          <label>Email address<input autoComplete="email" type="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label>
          {(mode==='login'||mode==='register'||mode==='reset')&&<label>Password<div className="password-field"><input autoComplete={mode==='login'?'current-password':'new-password'} required minLength={mode==='login'?1:8} type={showPassword?'text':'password'} value={password} onChange={event=>setPassword(event.target.value)} placeholder={mode==='login'?'Enter your password':'Create a password'}/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>}
          {mode==='login'&&<div className="auth-options"><label className="remember-option"><input type="checkbox" checked={remember} onChange={event=>setRemember(event.target.checked)}/> Remember me</label><button type="button" className="forgot-link" onClick={()=>changeMode('forgot')}>Forgot password?</button></div>}
          {mode==='register'&&<><label>Confirm password<div className="password-field"><input required minLength={8} type={showPassword?'text':'password'} value={confirm} onChange={event=>setConfirm(event.target.value)} placeholder="Enter your password again"/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label><div className="auth-field-grid"><label>Country<input autoComplete="country-name" value={country} onChange={event=>setCountry(event.target.value)} placeholder="Country"/></label><label>City or location<input autoComplete="address-level2" value={city} onChange={event=>setCity(event.target.value)} placeholder="City"/></label><label>Age<input type="number" min="7" max="120" required value={age} onChange={event=>setAge(event.target.value)} placeholder="Age"/></label><label>Gender<select value={gender} onChange={event=>setGender(event.target.value)}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Prefer not to say</option></select></label></div><label>Choose an estate<select value={estate} onChange={event=>setEstate(event.target.value)}>{estates.map(item=><option key={item} value={item}>{item} Estate</option>)}</select></label><label className="terms-option"><input type="checkbox" checked={accepted} onChange={event=>setAccepted(event.target.checked)}/><span>I agree to the Terms and Conditions and Privacy Policy.</span></label></>}
          {mode==='forgot'&&<p className="auth-hint">If your email is registered, you’ll receive a secure reset token. Check your inbox and spam folder.</p>}
          {mode==='forgot'&&<button type="button" className="reset-token-switch" onClick={()=>changeMode('reset')}>I already have a reset token</button>}
          {mode==='reset'&&<><label>Reset token<input required value={resetToken} onChange={event=>setResetToken(event.target.value)} placeholder="Paste the token from your email"/></label><label>Confirm new password<input required minLength={8} type="password" value={confirm} onChange={event=>setConfirm(event.target.value)} placeholder="Enter your new password again"/></label></>}
          {error&&<div className="auth-alert error" role="alert">{error}</div>}{message&&<div className="auth-alert success" role="status">{message}</div>}
          <button type="submit" className="auth-submit" disabled={busy}>{busy?<><LoaderCircle size={18} className="spin"/> Please wait…</>:mode==='login'?'Sign in':mode==='register'?'Create account':mode==='forgot'?'Send reset instructions':'Update password'}{!busy&&<ArrowUpRight size={18}/>}</button>
        </form>
        {mode==='login'&&<><p className="auth-bottom-line">New to Mount Zion City? <button type="button" onClick={()=>changeMode('register')}>Create an account</button></p><p className="auth-bottom-line guest-access">Just looking around? <button type="button" onClick={onClose}>Explore without signing in</button></p></>}
        {mode==='register'&&<p className="auth-bottom-line">Already have an account? <button type="button" onClick={()=>changeMode('login')}>Login</button></p>}
        <div className="auth-panel-foot"><ShieldCheck size={16}/> Your password is securely handled by the Mount Zion City backend.</div>
      </section>
    </div>
  </main>;
}
