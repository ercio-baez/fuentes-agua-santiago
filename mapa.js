(function(){
  var NS='http://www.w3.org/2000/svg';
  var GEO=window.GEO;
  var svg=document.getElementById('map'),box=document.getElementById('mapbox');
  var card=document.getElementById('card'),key=document.getElementById('key'),hint=document.getElementById('hint');

  /* ---------- Utilidades ---------- */
  function P(a){return [(a[0]+71)*869.6,(-33.2-a[1])*1042.5]}
  function el(parent,tag,attrs,text){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;parent.appendChild(e);return e}
  function h(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  function smooth(pts,closed){
    var p=pts.map(P),n=p.length,d='M'+p[0][0].toFixed(1)+' '+p[0][1].toFixed(1),last=closed?n:n-1;
    for(var i=0;i<last;i++){
      var g=function(j){return closed?p[(j+n)%n]:p[Math.max(0,Math.min(n-1,j))]};
      var p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);
      d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+' '+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+' '+
         (p2[0]-(p3[0]-p1[0])/6).toFixed(1)+' '+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
    }
    return d+(closed?' Z':'');
  }
  // Elementos anclados: mantienen su tamaño en pantalla al acercar o alejar
  var ANCH=[];
  function anchor(parent,lon,lat,cls,rot,small){
    var p=P([lon,lat]),g=el(parent,'g',cls?{class:cls}:{});
    ANCH.push({g:g,x:p[0],y:p[1],rot:rot||0,small:!!small});
    return g;
  }
  function label(parent,lon,lat,text,cls,lod,rot){
    var g=anchor(parent,lon,lat,lod||'',rot);
    return el(g,'text',{class:cls,x:0,y:0},text);
  }

  /* ---------- Datos ---------- */
  var HARD={lo:{r:'200–330',w:'la menos dura de la ciudad'},mid:{r:'300–500',w:'muy dura'},hi:{r:'550–700',w:'la más dura de la ciudad'}};
  var SRC={
    1:{k:'water',h:'mid',lon:-70.665,lat:-33.69},
    2:{k:'water',h:'mid',lon:-70.03,lat:-33.635,lab:['Embalse El Yeso',0,-19,'middle']},
    3:{k:'water',h:'mid',lon:-70.125,lat:-33.61,lab:['Laguna Negra',0,-19,'middle']},
    4:{k:'water',h:'mid',lon:-70.172,lat:-33.672,lab:['Lo Encañado',-17,5,'end']},
    5:{k:'water',h:'lo',lon:-70.71,lat:-33.42},
    6:{k:'infra',h:'mid',lon:-70.462,lat:-33.6,lab:['Toma Independiente',17,16]},
    7:{k:'infra',h:'mid',lon:-70.515,lat:-33.588,lab:['Las Vizcachas',17,-8]},
    8:{k:'infra',h:'mid',lon:-70.535,lat:-33.535,lab:['Planta La Florida',17,5]},
    9:{k:'infra',h:'mid',lon:-70.51,lat:-33.64,lab:['Estanques de Pirque',17,8]},
    10:{k:'infra',h:'lo',lon:-70.475,lat:-33.37,lab:['San Enrique',17,5]},
    11:{k:'infra',h:'lo',lon:-70.565,lat:-33.39,lab:['Lo Gallo',-17,-8,'end']},
    14:{k:'infra',h:'mid',lon:-70.53,lat:-33.452,lab:['Padre Hurtado',17,5]},
    12:{k:'ground',h:'hi',lon:-70.76,lat:-33.51,lab:['Pozos de Maipú',0,28,'middle']},
    13:{k:'ground',h:'hi',lon:-70.655,lat:-33.635,lab:['Cerro Negro–Lo Mena',0,28,'middle']}
  };
  var ORDER=[1,2,3,4,5,6,7,8,9,10,11,14,12,13];
  var KIND={water:'Agua superficial',infra:'Captación y tratamiento',ground:'Agua subterránea'};

  var RES='Estanque de reserva de agua potable. Forma parte de un plan de nueve estanques, con 54.000 m³ en total, anunciado en 2017 para La Reina, Peñalolén, La Florida, La Pintana y Puente Alto.';
  var REF='Ubicación referencial: la fuente pública solo indica la comuna.';
  var TANKS={
    A:{name:'Estanques Antonio Varas',com:'Providencia',lon:-70.612,lat:-33.443,desc:'Conjunto histórico de estanques, ligado al acueducto Laguna Negra. Desde aquí el agua se reparte hacia el centro de la ciudad.'},
    B:{name:'Estanques Lo Contador',com:'Providencia',lon:-70.613,lat:-33.419,desc:'Estanques en el faldeo del cerro San Cristóbal. Alimentan al sector norte: un estudio municipal de Conchalí los cita entre las fuentes de esa comuna.'},
    C:{name:'Estanque Santiago Poniente',com:'Estación Central',lon:-70.7,lat:-33.462,desc:'Estanque de regulación de 5.000 m³ con planta elevadora, parte del proyecto Santiago Poniente.',ref:'Ubicación referencial dentro de la comuna.'},
    D:{name:'Estanque de reserva La Reina',com:'La Reina',lon:-70.512,lat:-33.443,desc:RES,ref:REF},
    E:{name:'Estanque de reserva Peñalolén',com:'Peñalolén',lon:-70.518,lat:-33.482,desc:RES,ref:REF},
    F:{name:'Estanque de reserva La Florida',com:'La Florida',lon:-70.558,lat:-33.52,desc:RES,ref:REF},
    G:{name:'Estanque de reserva Puente Alto',com:'Puente Alto',lon:-70.56,lat:-33.583,desc:RES,ref:REF},
    H:{name:'Estanque de reserva La Pintana',com:'La Pintana',lon:-70.632,lat:-33.585,desc:RES,ref:REF}
  };

  // Recorridos esquemáticos del agua tratada dentro de la ciudad
  var NET=[
    {n:'Al centro',pts:[[-70.515,-33.588],[-70.548,-33.555],[-70.578,-33.51],[-70.6,-33.47],[-70.612,-33.443]],lab:[-70.572,-33.527,-56]},
    {n:'Al oriente',pts:[[-70.515,-33.588],[-70.52,-33.54],[-70.515,-33.49],[-70.53,-33.452],[-70.548,-33.42],[-70.565,-33.39]],lab:[-70.509,-33.515,-88]},
    {n:'Al norte',pts:[[-70.612,-33.443],[-70.613,-33.419],[-70.645,-33.395],[-70.675,-33.38],[-70.72,-33.36]],lab:[-70.662,-33.383,-24]},
    {n:'Al poniente',pts:[[-70.6,-33.47],[-70.65,-33.468],[-70.7,-33.462],[-70.76,-33.445]],lab:[-70.735,-33.449,-14]},
    {n:'Al sur',pts:[[-70.515,-33.588],[-70.56,-33.583],[-70.632,-33.585],[-70.69,-33.59]],lab:[-70.598,-33.581,0]}
  ];

  var STREETS=[
    {hw:1,closed:1,pts:[[-70.64,-33.367],[-70.605,-33.383],[-70.585,-33.4],[-70.582,-33.415],[-70.575,-33.432],[-70.572,-33.453],[-70.58,-33.468],[-70.59,-33.49],[-70.598,-33.512],[-70.605,-33.528],[-70.63,-33.537],[-70.663,-33.538],[-70.695,-33.53],[-70.735,-33.505],[-70.757,-33.48],[-70.762,-33.45],[-70.762,-33.42],[-70.768,-33.39],[-70.745,-33.367],[-70.7,-33.362]],labs:[['Américo Vespucio',-70.66,-33.5445,0],['A. Vespucio',-70.768,-33.435,-90]]},
    {hw:1,pts:[[-70.705,-33.3],[-70.69,-33.35],[-70.675,-33.395],[-70.662,-33.43],[-70.66,-33.47],[-70.664,-33.52],[-70.675,-33.56],[-70.7,-33.6],[-70.715,-33.66],[-70.73,-33.72]],labs:[['Ruta 5',-70.691,-33.335,-106],['Ruta 5',-70.712,-33.63,-104]]},
    {hw:1,pts:[[-70.722,-33.457],[-70.762,-33.45],[-70.82,-33.445],[-70.9,-33.43],[-70.97,-33.4]],labs:[['Ruta 68',-70.83,-33.441,-6]]},
    {hw:1,pts:[[-70.69,-33.472],[-70.735,-33.51],[-70.78,-33.55],[-70.84,-33.59],[-70.92,-33.63]],labs:[['Autopista del Sol',-70.812,-33.567,38]]},
    {pts:[[-70.722,-33.457],[-70.68,-33.452],[-70.65,-33.444],[-70.634,-33.437],[-70.615,-33.426],[-70.601,-33.418],[-70.583,-33.413],[-70.565,-33.409],[-70.545,-33.408]],labs:[['Alameda',-70.685,-33.4495,-6],['Apoquindo',-70.562,-33.4055,-3]]},
    {pts:[[-70.634,-33.437],[-70.627,-33.47],[-70.613,-33.5],[-70.6,-33.52],[-70.587,-33.56],[-70.576,-33.61]],labs:[['Vicuña Mackenna',-70.584,-33.57,-100]]},
    {pts:[[-70.65,-33.455],[-70.652,-33.49],[-70.66,-33.53],[-70.675,-33.565],[-70.7,-33.592]],labs:[['Gran Avenida',-70.659,-33.515,-100]]},
    {pts:[[-70.645,-33.445],[-70.64,-33.49],[-70.635,-33.54],[-70.63,-33.6],[-70.628,-33.64]],labs:[['Santa Rosa',-70.6295,-33.62,-93]]},
    {pts:[[-70.7,-33.497],[-70.652,-33.5],[-70.613,-33.503],[-70.58,-33.512]],labs:[['Departamental',-70.683,-33.4965,2]]},
    {pts:[[-70.627,-33.458],[-70.6,-33.462],[-70.578,-33.466],[-70.54,-33.472]],labs:[['Grecia',-70.557,-33.4675,8]]},
    {pts:[[-70.628,-33.452],[-70.6,-33.4525],[-70.572,-33.453]],labs:[['Irarrázaval',-70.597,-33.4505,0]]},
    {pts:[[-70.605,-33.4],[-70.575,-33.395],[-70.545,-33.385],[-70.525,-33.375]],labs:[['Kennedy',-70.537,-33.379,-24]]},
    {pts:[[-70.722,-33.457],[-70.742,-33.478],[-70.757,-33.51]],labs:[['Pajaritos',-70.736,-33.468,50]]},
    {pts:[[-70.576,-33.61],[-70.52,-33.597],[-70.44,-33.602],[-70.38,-33.612],[-70.362,-33.65],[-70.31,-33.74],[-70.235,-33.8],[-70.1,-33.835]],labs:[['Camino al Volcán',-70.34,-33.7,60]]}
  ];

  var ZONE={A:{co:'Aguas Andinas',f:'Río Maipo'},E:{co:'Aguas Cordillera',f:'Río Mapocho, con refuerzo del Maipo'},W:{co:'SMAPA (municipal)',f:'Pozos (agua subterránea)'}};
  var BASE=[1,2,3,4,6,7,9];
  var COM={},names=Object.keys(GEO);
  names.forEach(function(n){COM[n]={z:'A',s:BASE.slice(),h:'mid'}});
  function up(n,o){for(var k in o)COM[n][k]=o[k]}
  up('Lo Barnechea',{z:'E',s:[5,10,14],h:'lo'});
  up('Vitacura',{z:'E',s:[5,10,11,14],h:'lo',v:210});
  up('Las Condes',{z:'E',s:[5,10,11,14],h:'lo',v:330});
  up('Maipú',{z:'W',s:[12],h:'hi',v:590});
  up('Cerrillos',{z:'W',s:[12],h:'hi',v:620,note:'Una parte de la comuna la atiende Aguas Andinas con agua del Maipo.'});
  up('Estación Central',{note:'Una parte de la comuna la atiende SMAPA con agua de pozos, más dura.',s:BASE.concat([12])});
  ['La Florida','Puente Alto'].forEach(function(n){COM[n].s.push(8)});
  ['Ñuñoa','Providencia','La Reina'].forEach(function(n){COM[n].s.push(14)});
  ['San Bernardo','Puente Alto','La Pintana','El Bosque'].forEach(function(n){COM[n].s.push(13)});
  up('Santiago',{v:320});up('Providencia',{v:310});up('Peñalolén',{v:300});
  var mix='Recibe agua del Maipo, pero su dureza se parece a la de pozos: probablemente se mezcla con agua subterránea local.';
  up('Huechuraba',{h:'hi',v:690,note:mix});up('Quinta Normal',{h:'hi',v:600,note:mix});up('Renca',{h:'hi',v:560,note:mix});
  ['Pudahuel','San Bernardo','Puente Alto','La Reina'].forEach(function(n){COM[n].note='La prensa la cita entre las comunas con agua más dura de la región, sin dar una cifra.'});
  function comunasOf(id){return names.filter(function(n){return COM[n].s.indexOf(id)>=0}).sort(function(a,b){return a.localeCompare(b,'es')})}
  function tanksOf(n){return Object.keys(TANKS).filter(function(t){return TANKS[t].com===n})}

  var RIVERS=[
    {w:5,pts:[[-69.9,-34.02],[-70.05,-33.95],[-70.2,-33.88],[-70.21,-33.81],[-70.24,-33.775],[-70.3,-33.73],[-70.35,-33.64],[-70.37,-33.595],[-70.42,-33.585],[-70.49,-33.6],[-70.55,-33.62],[-70.62,-33.665],[-70.72,-33.71],[-70.82,-33.74],[-70.9,-33.75],[-70.96,-33.72],[-71.01,-33.7]]},
    {w:4,pts:[[-70.38,-33.37],[-70.44,-33.355],[-70.51,-33.36],[-70.58,-33.385],[-70.62,-33.42],[-70.66,-33.432],[-70.71,-33.42],[-70.78,-33.43],[-70.82,-33.5],[-70.84,-33.56],[-70.88,-33.61],[-70.93,-33.66],[-70.96,-33.72]]},
    {w:2.5,pts:[[-70.04,-33.655],[-70.1,-33.69],[-70.16,-33.73],[-70.24,-33.775]]},
    {w:2.5,pts:[[-69.93,-33.83],[-70.05,-33.82],[-70.21,-33.81]]},
    {w:2.5,pts:[[-69.95,-33.37],[-70.05,-33.44],[-70.14,-33.5],[-70.26,-33.55],[-70.37,-33.595]]},
    {w:2,pts:[[-70.36,-33.2],[-70.35,-33.29],[-70.38,-33.37]]},
    {w:2,pts:[[-70.2,-33.3],[-70.29,-33.36],[-70.38,-33.37]]},
    {w:1.6,pts:[[-70.46,-33.24],[-70.47,-33.3],[-70.475,-33.355]]}
  ];

  /* ---------- Dibujo ---------- */
  el(svg,'rect',{x:-3000,y:-3000,width:7000,height:7000,class:'m-land'});
  var foot=[[-70.42,-32.4],[-70.45,-33.2],[-70.47,-33.35],[-70.455,-33.5],[-70.47,-33.58],[-70.5,-33.7],[-70.55,-33.85],[-70.6,-34.0],[-70.68,-34.9]];
  el(svg,'path',{d:smooth(foot)+' L4000 2000 L4000 -1000 Z',class:'m-andes'});

  // Comunas, recortadas en el pie de monte
  var defs=el(svg,'defs',{}),cp=el(defs,'clipPath',{id:'pie'});
  var edge=foot.map(function(a){return [a[0]+0.045,a[1]]});
  el(cp,'path',{d:smooth(edge)+' L-3000 2000 L-3000 -1000 Z'});
  var gCom=el(svg,'g',{'clip-path':'url(#pie)'});
  var polys={},HCLS={lo:'hlo',mid:'hmid',hi:'hhi'};
  names.forEach(function(n){
    var d=GEO[n].r.map(function(r){return 'M'+r.map(function(a){var p=P(a);return p[0].toFixed(1)+' '+p[1].toFixed(1)}).join('L')+'Z'}).join('');
    var c=COM[n];
    polys[n]=el(gCom,'path',{d:d,class:'com z'+c.z+' '+HCLS[c.h],tabindex:0,role:'button','aria-label':n,'data-k':'c','data-id':n});
    polys[n].addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();select('c',n)}});
  });

  // Calles
  var gSt=el(svg,'g',{class:'L-st'});
  STREETS.forEach(function(s){el(gSt,'path',{d:smooth(s.pts,s.closed),class:'st'+(s.hw?' hw':' m1')})});

  // Agua
  RIVERS.forEach(function(r){el(svg,'path',{d:smooth(r.pts),class:'m-river','stroke-width':r.w})});
  function lake(lon,lat,rx,ry,rot){var p=P([lon,lat]);el(svg,'ellipse',{cx:p[0],cy:p[1],rx:rx,ry:ry,transform:'rotate('+rot+' '+p[0]+' '+p[1]+')',class:'m-lake'})}
  lake(-70.065,-33.668,30,9,-28);lake(-70.125,-33.648,8,23,8);lake(-70.148,-33.672,5,9,20);

  // Red: acueducto de agua cruda y recorridos del agua tratada
  var gNet=el(svg,'g',{class:'L-net'});
  el(gNet,'path',{d:smooth([[-70.135,-33.665],[-70.19,-33.715],[-70.26,-33.715],[-70.315,-33.635],[-70.36,-33.565],[-70.43,-33.555],[-70.515,-33.588]]),class:'m-aq'});
  NET.forEach(function(l){el(gNet,'path',{d:smooth(l.pts),class:'m-net casing'});});
  NET.forEach(function(l){el(gNet,'path',{d:smooth(l.pts),class:'m-net'});});

  // Rótulos
  var gLab=el(svg,'g',{});
  var gStL=el(gLab,'g',{class:'L-st'}),gNetL=el(gLab,'g',{class:'L-net'});
  STREETS.forEach(function(s){s.labs.forEach(function(l){label(gStL,l[1],l[2],l[0],'t-st','m2',l[3])})});
  NET.forEach(function(l){label(gNetL,l.lab[0],l.lab[1],l.n,'t-net','m2',l.lab[2])});
  label(gNetL,-70.392,-33.548,'Acueducto Laguna Negra','t-aq','m1',-4);
  [[-70.76,-33.757,'RÍO MAIPO',14,''],[-70.03,-33.99,'Río Maipo',-22,''],[-70.895,-33.58,'RÍO MAPOCHO',52,''],
   [-70.2,-33.505,'Río Colorado',26,'m1'],[-70.06,-33.848,'Río Volcán',-3,'m1'],[-70.14,-33.748,'Río Yeso',33,'m1'],
   [-70.31,-33.275,'Río San Francisco',-80,'m1'],[-70.27,-33.325,'Río Molina',33,'m1'],[-70.5,-33.275,'Estero Arrayán',-84,'m2']
  ].forEach(function(r){label(gLab,r[0],r[1],r[2],'t-riv',r[4],r[3])});
  [[-70.655,-33.475,'SANTIAGO','x0',17],[-70.25,-33.93,'CORDILLERA DE LOS ANDES','',13],[-70.9,-33.3,'Valle central','',12],
   [-70.33,-33.625,'San José de Maipo','m1',12],[-70.57,-33.68,'Pirque','m1',12]
  ].forEach(function(p){label(gLab,p[0],p[1],p[2],'t-place',p[3]).setAttribute('style','font-size:'+p[4]+'px')});
  [[-70.21,-33.235,'Cerro El Plomo','5.424 m'],[-69.9,-33.79,'Volcán San José','5.856 m']].forEach(function(k){
    var g=anchor(gLab,k[0],k[1],'');
    el(g,'path',{d:'M-7 5 L0 -7 L7 5 Z',class:'m-peak'});
    el(g,'text',{class:'t-place',x:0,y:19},k[2]);
    el(g,'text',{class:'t-place m1',x:0,y:32,style:'font-size:11px'},k[3]);
  });
  var LBL={'Lo Barnechea':[-70.515,-33.345],'Las Condes':[-70.535,-33.415],'Peñalolén':[-70.548,-33.49],'La Florida':[-70.585,-33.535],
    'Puente Alto':[-70.578,-33.603],'San Bernardo':[-70.708,-33.6],'Maipú':[-70.795,-33.53],'Pudahuel':[-70.79,-33.44],'La Reina':[-70.552,-33.44],
    'Quilicura':[-70.735,-33.345],'Huechuraba':[-70.64,-33.355],'Vitacura':[-70.585,-33.375],'Cerrillos':[-70.713,-33.497],'Quinta Normal':[-70.699,-33.432]};
  var BIG={'Lo Barnechea':1,'Las Condes':1,'Peñalolén':1,'La Florida':1,'Puente Alto':1,'San Bernardo':1,'Maipú':1,'Pudahuel':1,'Quilicura':1,'Huechuraba':1,'La Pintana':1};
  var LINES={'Pedro Aguirre Cerda':['P. Aguirre','Cerda'],'Independencia':['Indepen-','dencia']};
  names.forEach(function(n){
    var a=LBL[n]||GEO[n].c,lines=LINES[n]||(n.length>9&&n.lastIndexOf(' ')>0?[n.slice(0,n.lastIndexOf(' ')),n.slice(n.lastIndexOf(' ')+1)]:[n]);
    var g=anchor(gLab,a[0],a[1],BIG[n]?'m2':'m3'),t=el(g,'text',{class:'t-com',x:0,y:-(lines.length-1)*6+4});
    lines.forEach(function(l,i){el(t,'tspan',{x:0,dy:i?13:0},l)});
    if(COM[n].v)el(t,'tspan',{x:0,dy:13,class:'hv'},COM[n].v);
  });

  // Marcadores
  var gMk=el(svg,'g',{}),marks={};
  var gTk=el(gMk,'g',{class:'L-net m1'});
  Object.keys(TANKS).forEach(function(id){
    var t=TANKS[id],g=anchor(gTk,t.lon,t.lat,'mk',0,true);
    g.setAttribute('data-k','t');g.setAttribute('data-id',id);g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label',t.name);
    el(g,'rect',{x:-8.5,y:-8.5,width:17,height:17,rx:2,transform:'rotate(45)',class:'mk-tank'});
    el(g,'text',{x:0,y:4.5,class:'t-num',style:'font-size:12.5px'},id);
    el(g,'text',{x:0,y:-17,class:'t-lab m3','text-anchor':'middle',style:'font-size:12px'},t.name.replace('Estanques ','').replace('Estanque de reserva ','Reserva ').replace('Estanque ',''));
    el(g,'circle',{r:19,class:'hit'});
    g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();select('t',id)}});
    marks['t'+id]=g;
  });
  ORDER.forEach(function(id){
    var s=SRC[id],g=anchor(gMk,s.lon,s.lat,'mk',0,true);
    g.setAttribute('data-k','s');g.setAttribute('data-id',id);g.setAttribute('tabindex',0);g.setAttribute('role','button');
    if(s.k==='infra')el(g,'rect',{x:-11,y:-11,width:22,height:22,class:'mk-infra'});
    else el(g,'circle',{r:12,class:s.k==='ground'?'mk-ground':'mk-water'});
    el(g,'text',{x:0,y:5,class:'t-num'},id);
    if(s.lab)el(g,'text',{x:s.lab[1],y:s.lab[2],class:'t-lab '+(id>=2&&id<=4?'m1':'m2'),'text-anchor':s.lab[3]||'start'},s.lab[0]);
    el(g,'circle',{r:20,class:'hit'});
    g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();select('s',id)}});
    marks['s'+id]=g;
  });

  /* ---------- Lista de la página ---------- */
  function toMap(){box.scrollIntoView({behavior:'smooth',block:'start'})}
  function listItem(li,kind,id){
    li.tabIndex=0;li.setAttribute('role','button');
    function go(){select(kind,id);toMap()}
    li.addEventListener('click',go);
    li.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}});
  }
  document.querySelectorAll('.groups li').forEach(function(li){
    var id=+li.querySelector('.n').textContent,s=SRC[id];if(!s)return;
    s.name=li.querySelector('b').textContent;s.desc=li.querySelector('p').textContent;s.li=li;
    marks['s'+id].setAttribute('aria-label',s.name);
    listItem(li,'s',id);
  });
  var tl=document.getElementById('tanklist');
  Object.keys(TANKS).forEach(function(id){
    var t=TANKS[id],li=h('li'),d=h('div');
    li.appendChild(h('span','n',id));d.appendChild(h('b',null,t.name));d.appendChild(h('p',null,t.desc));
    var to=h('p','to');to.appendChild(h('i',null,'Comuna'));to.appendChild(document.createTextNode(t.com+(t.ref?'. '+t.ref:'')));d.appendChild(to);
    li.appendChild(d);tl.appendChild(li);t.li=li;listItem(li,'t',id);
  });

  /* ---------- Vista: mover y acercar ---------- */
  var W=1,H=1,view={cx:330,cy:310,w:500},raf=0;
  var VIEWS={city:[95,95,560,525],basin:[0,0,1000,834]};
  function measure(){var r=box.getBoundingClientRect();W=r.width||1;H=r.height||1}
  function clamp(){
    view.w=Math.max(35,Math.min(1700,view.w));
    view.cx=Math.max(0,Math.min(1000,view.cx));view.cy=Math.max(0,Math.min(834,view.cy));
  }
  function draw(){
    raf=0;clamp();
    var w=view.w,hh=w*H/W,s=W/w,z=s<0.55?0:s<1.2?1:s<2.2?2:3;
    svg.setAttribute('viewBox',(view.cx-w/2).toFixed(2)+' '+(view.cy-hh/2).toFixed(2)+' '+w.toFixed(2)+' '+hh.toFixed(2));
    svg.setAttribute('data-z',z);
    for(var i=0;i<ANCH.length;i++){
      var a=ANCH[i],f=(a.small&&z===0?0.78:1)/s;
      a.g.setAttribute('transform','translate('+a.x.toFixed(1)+' '+a.y.toFixed(1)+')'+(a.rot?' rotate('+a.rot+')':'')+' scale('+f.toFixed(4)+')');
    }
  }
  function redraw(){if(!raf)raf=requestAnimationFrame(draw)}
  function fit(b){
    var bw=b[2]-b[0],bh=b[3]-b[1];
    return {cx:(b[0]+b[2])/2,cy:(b[1]+b[3])/2,w:Math.max(bw,bh*W/H)*1.04};
  }
  var tween=0;
  function goTo(t){
    cancelAnimationFrame(tween);
    var a={cx:view.cx,cy:view.cy,w:view.w},t0=performance.now();
    (function step(now){
      var k=Math.min(1,(now-t0)/350);k=k*(2-k);
      view.cx=a.cx+(t.cx-a.cx)*k;view.cy=a.cy+(t.cy-a.cy)*k;view.w=a.w*Math.pow(t.w/a.w,k);
      draw();if(k<1)tween=requestAnimationFrame(step);
    })(t0);
  }
  function zoomAt(factor,px,py){
    var s=W/view.w,wx=view.cx+(px-W/2)/s,wy=view.cy+(py-H/2)/s;
    view.w=Math.max(35,Math.min(1700,view.w*factor));
    var s2=W/view.w;view.cx=wx-(px-W/2)/s2;view.cy=wy-(py-H/2)/s2;redraw();
  }
  var bCity=document.getElementById('v-city'),bBasin=document.getElementById('v-basin');
  function preset(name){
    bCity.setAttribute('aria-pressed',name==='city');bBasin.setAttribute('aria-pressed',name==='basin');
    goTo(fit(VIEWS[name]));
  }
  function freeView(){bCity.setAttribute('aria-pressed',false);bBasin.setAttribute('aria-pressed',false);hint.classList.add('off')}
  bCity.addEventListener('click',function(){preset('city')});
  bBasin.addEventListener('click',function(){preset('basin')});
  document.getElementById('z-in').addEventListener('click',function(){freeView();zoomAt(0.6,W/2,H/2)});
  document.getElementById('z-out').addEventListener('click',function(){freeView();zoomAt(1/0.6,W/2,H/2)});

  var pts={},moved=false,downAt=0;
  function ids(){return Object.keys(pts)}
  function local(e){var r=box.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  svg.addEventListener('pointerdown',function(e){
    if(e.pointerType==='mouse'&&e.button!==0)return;
    cancelAnimationFrame(tween);
    try{svg.setPointerCapture(e.pointerId)}catch(err){}
    pts[e.pointerId]=local(e);
    if(ids().length===1){moved=false;downAt=performance.now();pts[e.pointerId].sx=pts[e.pointerId].x;pts[e.pointerId].sy=pts[e.pointerId].y}
    else moved=true;
  });
  svg.addEventListener('pointermove',function(e){
    var p=pts[e.pointerId];if(!p)return;
    var n=local(e),k=ids();
    if(k.length===1){
      if(!moved&&Math.abs(n.x-p.sx)+Math.abs(n.y-p.sy)>7){moved=true;svg.classList.add('drag');freeView()}
      if(moved){var s=W/view.w;view.cx-=(n.x-p.x)/s;view.cy-=(n.y-p.y)/s;redraw()}
      p.x=n.x;p.y=n.y;
    }else if(k.length===2){
      var o=pts[k[0]==e.pointerId?k[1]:k[0]];
      var d0=Math.hypot(p.x-o.x,p.y-o.y),m0={x:(p.x+o.x)/2,y:(p.y+o.y)/2};
      p.x=n.x;p.y=n.y;
      var d1=Math.hypot(p.x-o.x,p.y-o.y),m1={x:(p.x+o.x)/2,y:(p.y+o.y)/2};
      var s0=W/view.w;view.cx-=(m1.x-m0.x)/s0;view.cy-=(m1.y-m0.y)/s0;
      if(d0>0&&d1>0)zoomAt(d0/d1,m1.x,m1.y);
      freeView();
    }
  });
  function endPointer(e){
    var p=pts[e.pointerId];if(!p)return;
    delete pts[e.pointerId];
    if(!ids().length){
      svg.classList.remove('drag');
      if(e.type==='pointerup'&&!moved&&performance.now()-downAt<700){
        try{svg.releasePointerCapture(e.pointerId)}catch(err){}
        var t=document.elementFromPoint(e.clientX,e.clientY);
        t=t&&t.closest?t.closest('[data-k]'):null;
        if(t&&svg.contains(t)){var id=t.getAttribute('data-id');select(t.getAttribute('data-k'),t.getAttribute('data-k')==='s'?+id:id)}
        else select();
      }
    }
  }
  svg.addEventListener('pointerup',endPointer);
  svg.addEventListener('pointercancel',endPointer);
  svg.addEventListener('wheel',function(e){
    if(!e.ctrlKey)return;
    e.preventDefault();freeView();var l=local(e);zoomAt(Math.pow(1.0022,e.deltaY),l.x,l.y);
  },{passive:false});
  window.addEventListener('resize',function(){measure();redraw()});

  /* ---------- Ficha y selección ---------- */
  function hardEl(cls,v){return h('span','hard '+cls,(v?v:HARD[cls].r)+' mg/L')}
  function chips(items,fn,lab){var d=h('div','chips');items.forEach(function(it){var b=h('button',null,lab(it));b.type='button';b.addEventListener('click',function(){fn(it)});d.appendChild(b)});return d}
  function row(dl,k,v){dl.appendChild(h('dt',null,k));var dd=h('dd');if(typeof v==='string')dd.textContent=v;else dd.appendChild(v);dl.appendChild(dd)}

  function select(kind,id){
    var on={},onC={};
    card.textContent='';
    if(kind==='s'){
      var s=SRC[id],cs=comunasOf(id);on['s'+id]=1;cs.forEach(function(n){onC[n]=1});
      card.appendChild(h('p','kind',KIND[s.k]+' · n.º '+id));card.appendChild(h('h3',null,s.name));card.appendChild(h('p',null,s.desc));
      var dl=h('dl'),hw=h('span');hw.appendChild(hardEl(s.h));hw.appendChild(document.createTextNode(' '+(id===13?'estimado, sin cifra publicada':HARD[s.h].w)));
      row(dl,'Dureza',hw);card.appendChild(dl);
      card.appendChild(h('h4',null,'Comunas que abastece ('+cs.length+')'));
      card.appendChild(chips(cs,function(n){select('c',n)},function(n){return n}));
    }else if(kind==='c'){
      var c=COM[id],z=ZONE[c.z],tk=tanksOf(id);onC[id]=1;c.s.forEach(function(i){on['s'+i]=1});tk.forEach(function(t){on['t'+t]=1});
      card.appendChild(h('p','kind','Comuna'));card.appendChild(h('h3',null,id));
      var dl2=h('dl');row(dl2,'Fuente principal',z.f);row(dl2,'Empresa',z.co);
      var hw2=h('span');hw2.appendChild(hardEl(c.h,c.v));
      hw2.appendChild(document.createTextNode(c.v?' dato de prensa, hacia 2024':' rango estimado por su fuente'));
      row(dl2,'Dureza',hw2);card.appendChild(dl2);
      if(c.note)card.appendChild(h('p',null,c.note));
      card.appendChild(h('h4',null,'Fuentes y obras que la abastecen'));
      card.appendChild(chips(c.s,function(i){select('s',i)},function(i){return i+' · '+SRC[i].name}));
      if(tk.length){card.appendChild(h('h4',null,'Estanques en la comuna'));card.appendChild(chips(tk,function(t){select('t',t)},function(t){return t+' · '+TANKS[t].name}))}
    }else if(kind==='t'){
      var t=TANKS[id];on['t'+id]=1;onC[t.com]=1;
      card.appendChild(h('p','kind','Estanque de la red · '+id));card.appendChild(h('h3',null,t.name));card.appendChild(h('p',null,t.desc));
      if(t.ref)card.appendChild(h('p',null,t.ref));
      card.appendChild(h('h4',null,'Comuna'));
      card.appendChild(chips([t.com],function(n){select('c',n)},function(n){return n}));
    }else{
      card.appendChild(h('p','kind','Detalle'));card.appendChild(h('h3',null,'Toca una comuna o un número'));
      card.appendChild(h('p',null,'Verás de dónde viene el agua, qué empresa la entrega y qué tan dura es. Los números son fuentes y plantas; las letras, estanques de la red. La vista Cuenca muestra los embalses de la cordillera.'));
      card.appendChild(h('h4',null,'Para empezar'));
      card.appendChild(chips(['Santiago','Maipú','Vitacura','Puente Alto'],function(n){select('c',n)},function(n){return n}));
    }
    var any=!!kind;
    svg.classList.toggle('dim',any);
    for(var m in marks)marks[m].classList.toggle('on',!!on[m]);
    names.forEach(function(n){polys[n].classList.toggle('on',!!onC[n])});
    ORDER.forEach(function(i){if(SRC[i].li)SRC[i].li.classList.toggle('on',!!on['s'+i])});
    Object.keys(TANKS).forEach(function(t){TANKS[t].li.classList.toggle('on',!!on['t'+t])});
    if(any){var cl=h('button',null,'Quitar selección');cl.type='button';cl.addEventListener('click',function(){select()});var d=h('div','chips');d.style.marginTop='14px';d.appendChild(cl);card.appendChild(d)}
  }

  /* ---------- Capas y simbología ---------- */
  var bS=document.getElementById('m-src'),bH=document.getElementById('m-hard'),mode='src';
  function legend(){
    key.textContent='';
    var items=(mode==='src'?[['var(--zone-a)','Comunas con agua del Maipo'],['var(--zone-e)','Comunas con agua del Mapocho y Maipo'],['var(--zone-w)','Comunas con agua de pozos']]
      :[['var(--h1)','Dureza 200–330 mg/L'],['var(--h2)','Dureza 300–500 mg/L'],['var(--h3)','Dureza 550–700 mg/L']])
      .concat([['river','Río'],['lake','Embalse o laguna'],['plant','Planta, toma o estanque de agua cruda (número)'],['well','Pozos (número)'],['tank','Estanque de la red (letra)'],['aq','Acueducto de agua cruda'],['net','Recorrido del agua tratada'],['road','Calles y autopistas']]);
    items.forEach(function(it){var s=h('span'),i=h('i');if(it[0].indexOf('var')===0)i.style.background=it[0];else i.className=it[0];s.appendChild(i);s.appendChild(document.createTextNode(it[1]));key.appendChild(s)});
  }
  function setMode(m){mode=m;svg.setAttribute('data-mode',m);bS.setAttribute('aria-pressed',m==='src');bH.setAttribute('aria-pressed',m==='hard');legend()}
  bS.addEventListener('click',function(){setMode('src')});bH.addEventListener('click',function(){setMode('hard')});
  function layer(btnId,cls){
    var b=document.getElementById(btnId);
    b.addEventListener('click',function(){var onNow=b.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',!onNow);svg.classList.toggle(cls,onNow)});
  }
  layer('l-st','no-st');layer('l-net','no-net');

  measure();var v0=fit(VIEWS.city);view.cx=v0.cx;view.cy=v0.cy;view.w=v0.w;
  setMode('src');select();draw();
  setTimeout(function(){hint.classList.add('off')},6000);
})();
