/* Ведьмин домик — акварельная кукла v2.
   Используются готовые PNG/SVG в едином холсте 800 x 1600.
   Не изменяет код огорода, котла или других игровых систем. */
(() => {
  'use strict';

  const ROOT = 'assets/character/v2/';
  const CATALOG_URL = ROOT + 'catalog.json';
  const EYE_PALETTE = [
    {id:'blue',name:'Голубые',color:null},
    {id:'green',name:'Изумрудные',color:'#3abf82'},
    {id:'red',name:'Рубиновые',color:'#e04a61'},
    {id:'violet',name:'Аметистовые',color:'#9c62dc'},
    {id:'amber',name:'Янтарные',color:'#d89a39'},
    {id:'pink',name:'Розовые',color:'#f07ab9'},
    {id:'black',name:'Чёрные',color:'#2b2538'},
    {id:'silver',name:'Серебряные',color:'#a9b5ca'}
  ];
  const CATEGORIES = [
    {id:'hair',title:'Причёски',icon:'✧'},
    {id:'eyes',title:'Глаза',icon:'◉'},
    {id:'tops',title:'Блузки',icon:'♧'},
    {id:'skirts',title:'Юбки',icon:'❀'},
    {id:'dresses',title:'Платья',icon:'✦'},
    {id:'shoes',title:'Обувь',icon:'♢'}
  ];
  const DEFAULT = {
    base:'base.png',
    eyesOverlay:'eyes.svg',
    hair:[
      {id:'hairstyle-1',name:'Золотые локоны',file:'hairstyle-1.png'},
      {id:'hairstyle-2',name:'Рыжая коса',file:'hairstyle-2.png'},
      {id:'hairstyle-3',name:'Чёрные прямые',file:'hairstyle-3.png'},
      {id:'hairstyle-4',name:'Розовые пучки',file:'hairstyle-4.png'}
    ],
    tops:[{id:'blouse-1',name:'Садовая блузка',file:'blouse-1.png'}],
    skirts:[{id:'skirt-1',name:'Садовая юбка',file:'skirt-1.png'}],
    dresses:[{id:'dress-1',name:'Романтичное платье',file:'dress-1.png'}],
    shoes:[
      {id:'shoes-1',name:'Милые туфли',file:'shoes-1.png'},
      {id:'shoes-2',name:'Садовые ботинки',file:'shoes-2.png'},
      {id:'shoes-3',name:'Волшебная обувь',file:'shoes-3.png'}
    ]
  };
  let catalog = structuredClone(DEFAULT);
  let catalogPromise;
  const missingAssets = new Set();
  const invalidAssets = new Map();
  const safeName = value => typeof value === 'string' && /^[a-z0-9_/-]+\.(?:png|webp|svg)$/i.test(value) && !value.includes('..') ? value : '';
  const safeId = value => typeof value === 'string' && /^[a-z0-9_-]{1,48}$/i.test(value) ? value : '';
  const html = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function validateCatalog(data){
    if(!data || typeof data!=='object')return;
    const next={...catalog};
    next.base=safeName(data.base)||catalog.base;
    next.eyesOverlay=safeName(data.eyesOverlay)||catalog.eyesOverlay;
    for(const key of ['hair','tops','skirts','dresses','shoes']){
      if(!Array.isArray(data[key]))continue;
      const list=data[key].slice(0,100).map(x=>({
        id:safeId(x?.id), name:String(x?.name||'').slice(0,65),file:safeName(x?.file)
      })).filter(x=>x.id && x.name && x.file);
      if(list.length)next[key]=list;
    }
    catalog=next;
  }
  function loadCatalog(){
    if(catalogPromise)return catalogPromise;
    catalogPromise=fetch(CATALOG_URL,{cache:'no-cache'})
      .then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();})
      .then(validateCatalog)
      .catch(err=>console.info('Используем встроенный каталог v2:',err.message));
    return catalogPromise;
  }
  const options=category=>catalog[category]||[];
  const option=(category,id)=>options(category).find(x=>x.id===id)||null;
  const defaultId=key=>options(key)[0]?.id||'';
  function appearanceFrom(character){
    const data=character?.appearance||{};
    const selected=(key,fallback)=>option(key,data[key])?data[key]:fallback;
    return {
      name:String(character?.name||'Луна').slice(0,24),
      hair:selected('hair',defaultId('hair')),
      tops:selected('tops',defaultId('tops')),
      skirts:selected('skirts',defaultId('skirts')),
      dresses:selected('dresses',defaultId('dresses')),
      shoes:selected('shoes',defaultId('shoes')),
      outfitMode:data.outfitMode==='dress'?'dress':'separates',
      eyeColor:EYE_PALETTE.some(x=>x.id===data.eyeColor)?data.eyeColor:'blue'
    };
  }
  // Paths are tried in order: initially the flat folder from the screenshot;
  // then older suggested category folders, if files were uploaded there.
  const subdirs={
    'base.png':['base/'],
    'eyes.svg':['eyes/'],
    'hairstyle-1.png':['hair/'], 'hairstyle-2.png':['hair/'],
    'hairstyle-3.png':['hair/'], 'hairstyle-4.png':['hair/'],
    'blouse-1.png':['tops/'], 'skirt-1.png':['skirts/'],
    'dress-1.png':['dresses/'],
    'shoes-1.png':['shoes/'], 'shoes-2.png':['shoes/'], 'shoes-3.png':['shoes/']
  };
  function pathsFor(file){
    const safe=safeName(file);if(!safe)return [];
    // Catalog entries can include e.g. "hair/hairstyle-5.png" directly.
    const baseName=safe.split('/').pop();
    return [...new Set([
      ROOT+safe,
      ...(subdirs[baseName]||[]).map(dir=>ROOT+dir+baseName),
      'assets/character/'+safe,
      'assets/character/'+baseName
    ])];
  }
  function layer(file,kind='normal',color='',role=''){
    if(!safeName(file))return '';
    if(kind==='eyes' && !color)return '';
    if(kind==='eyes'){
      return `<span class="witch-doll-layer witch-doll-eye-tint" data-eye-asset="${html(file)}" data-eye-color="${html(color)}" aria-hidden="true"></span>`;
    }
    const first=pathsFor(file)[0];
    return `<span class="witch-doll-layer" data-asset-name="${html(file)}" aria-hidden="true"><img alt="" src="${html(first)}" data-layer-role="${html(role)}" draggable="false"></span>`;
  }
  function spriteHtml(appearance, variant='full'){
    const a=appearance||{};
    const hair=option('hair',a.hair)||options('hair')[0];
    const top=option('tops',a.tops)||options('tops')[0];
    const skirt=option('skirts',a.skirts)||options('skirts')[0];
    const dress=option('dresses',a.dresses)||options('dresses')[0];
    const shoes=option('shoes',a.shoes)||options('shoes')[0];
    const eye=EYE_PALETTE.find(x=>x.id===a.eyeColor)||EYE_PALETTE[0];
    return `<span class="witch-doll witch-doll--${variant}" role="img" aria-label="Твоя ведьмочка">
      ${layer(catalog.base,'normal','','base')}
      ${layer(shoes?.file,'normal','','shoes')}
      ${a.outfitMode==='dress'
        ? layer(dress?.file,'normal','','dresses')
        : layer(skirt?.file,'normal','','skirts')+layer(top?.file,'normal','','tops')}
      ${layer(hair?.file,'normal','','hair')}
      ${layer(catalog.eyesOverlay,'eyes',eye.color)}
    </span>`;
  }
  function optionCards(draft,key){
    const list=options(key);
    const selected=draft[key];
    const cards=list.map(o=>`<button type="button" class="witch-editor-option ${selected===o.id?'is-selected':''}" data-action="editor-option" data-category="${key}" data-id="${html(o.id)}" aria-pressed="${selected===o.id}">
      <span class="witch-editor-option-art witch-editor-option-art--${key}"><img data-asset-name="${html(o.file)}" src="${html(pathsFor(o.file)[0])}" alt="" loading="lazy"></span>
      <strong>${html(o.name)}</strong>
    </button>`).join('');
    return `<div class="witch-editor-options">${cards}</div>`;
  }
  function controls(draft,category){
    if(category==='eyes'){
      return `<div class="witch-editor-intro"><h3>Цвет глаз</h3><p>Твой eyes.svg используется как маска для цвета. Блики и рисунок глаз остаются на базовой кукле.</p></div>
        <div class="witch-editor-swatches">${EYE_PALETTE.map(c=>{
          const bg=c.color || '#7abdd0';
          return `<button type="button" class="witch-editor-swatch ${draft.eyeColor===c.id?'is-selected':''}" data-action="editor-eye-color" data-id="${c.id}" title="${html(c.name)}" aria-label="${html(c.name)}" aria-pressed="${draft.eyeColor===c.id}"><span style="background:${bg}"></span></button>`;
        }).join('')}</div><p class="witch-editor-selection">${html(EYE_PALETTE.find(x=>x.id===draft.eyeColor)?.name||'Голубые')}</p>`;
    }
    const info={
      hair:['Причёски','Выбери волосы для своей ведьмочки.'],
      tops:['Блузки','Блузка сочетается с выбранной юбкой.'],
      skirts:['Юбки','Юбка сочетается с выбранной блузкой.'],
      dresses:['Платья','Платье заменяет блузку и юбку.'],
      shoes:['Обувь','Подбери обувь к своему наряду.']
    }[category]||['Гардероб',''];
    const modeTip=category==='dresses' && draft.outfitMode==='separates' ? '<p class="witch-editor-selection">Сейчас надеты блузка и юбка.</p>' : '';
    return `<div class="witch-editor-intro"><h3>${info[0]}</h3><p>${info[1]}</p></div>${optionCards(draft,category)}${modeTip}`;
  }
  function editorHtml(draft,active='hair'){
    const idx=Math.max(0,CATEGORIES.findIndex(x=>x.id===active));
    return `<section class="witch-editor-shell" aria-label="Редактор персонажа">
      <div class="witch-editor-stage">
        <div class="witch-editor-topline"><span>✦ Ведьмин домик</span><span>НОВЫЙ ОБЛИК <em>${String(idx+1).padStart(2,'0')} / 06</em></span></div>
        <div class="witch-editor-doll-holder">
          ${spriteHtml(draft)}
        </div>
        <div class="witch-editor-stage-footer"><span>✦ Твоя ведьмочка</span><span class="witch-editor-hint">Акварельные слои · 800 × 1600</span></div>
        <p class="witch-editor-asset-warning" role="status" hidden></p>
      </div>
      <div class="witch-editor-sidebar">
        <div class="witch-editor-sidebar-head"><div class="witch-editor-overline">✧ Волшебный гардероб</div><h2>Облик ведьмочки</h2><p>Создай свой сказочный образ</p></div>
        <div class="witch-editor-namebox"><label for="witch-editor-name">Имя ведьмочки</label><input id="witch-editor-name" maxlength="24" value="${html(draft.name)}" autocomplete="off"></div>
        <div class="witch-editor-tabs" role="group" aria-label="Категории внешности">
          ${CATEGORIES.map(c=>`<button class="witch-editor-tab ${active===c.id?'is-selected':''}" data-action="editor-tab" data-id="${c.id}" type="button" aria-pressed="${active===c.id}"><span class="witch-editor-tab-icon">${c.icon}</span><span>${c.title}</span></button>`).join('')}
        </div>
        <div class="witch-editor-controls" aria-live="polite">${controls(draft,active)}</div>
        <div class="witch-editor-actions"><p>Все изменения применятся после сохранения.</p><div class="witch-editor-action-row">
          <button class="witch-editor-back" type="button" data-action="editor-cancel">← Отмена</button>
          <button class="witch-editor-save" type="button" data-action="editor-save">Сохранить образ ✧</button>
        </div></div>
      </div>
    </section>`;
  }
  function showErrors(root){
    const warning=root.querySelector('.witch-editor-asset-warning');
    if(!warning)return;
    const errors=[
      ...[...missingAssets].map(file=>'Файл не загрузился: '+file+' (проверь путь и регистр букв)'),
      ...[...invalidAssets].map(([file,reason])=>file+': '+reason)
    ];
    warning.hidden=errors.length===0;
    warning.textContent=errors.join(' • ');
  }
  // Check whether a variant PNG accidentally includes a whole doll or a white canvas.
  // This is diagnostic only: real layers must still be prepared in Figma as isolated art.
  function inspectLayer(img,file,role,root){
    if(!role || role==='base' || !img.isConnected || !/\.png$/i.test(file))return;
    try{
      const c=document.createElement('canvas');c.width=48;c.height=96;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.clearRect(0,0,48,96);ctx.drawImage(img,0,0,48,96);
      const pixels=ctx.getImageData(0,0,48,96).data;
      const alphaAt=(x,y)=>pixels[4*(y*48+x)+3];
      // Nontransparent corners are a strong sign that the PNG has a background.
      const corners=[[0,0],[47,0],[0,95],[47,95]];
      if(corners.filter(([x,y])=>alphaAt(x,y)>180).length>=3){
        invalidAssets.set(file,'фон непрозрачный; экспортируй PNG с прозрачностью');
        img.classList.add('is-missing');showErrors(root);return;
      }
      const forbidden={hair:[.65,.97],tops:[.68,.97],skirts:[.04,.23],dresses:[.04,.22],shoes:[.05,.66]};
      const zone=forbidden[role];if(!zone)return;
      const y0=Math.floor(zone[0]*96),y1=Math.ceil(zone[1]*96);
      let samples=0,opaque=0;
      // Sample the center and both sides, without assuming where the garment sits.
      for(let y=y0;y<y1;y++)for(let x=8;x<40;x++){
        samples++; if(alphaAt(x,y)>100)opaque++;
      }
      if(opaque>samples*.018){
        const subject={hair:'волосы',tops:'блузка',skirts:'юбка',dresses:'платье',shoes:'обувь'}[role];
        invalidAssets.set(file,'похоже, на PNG есть тело или другие детали; нужен только слой «'+subject+'»');
        // Hide the suspicious layer rather than letting it erase already-rendered clothes.
        img.classList.add('is-missing');
      }else{invalidAssets.delete(file);}
      showErrors(root);
    }catch(err){console.debug('Проверка прозрачности пропущена:',file,err.message);}
  }
  function retryImage(img,file,root,important=true){
    const paths=pathsFor(file);if(!paths.length)return;
    let index=0;
    const next=()=>{
      index++;
      if(index<paths.length){img.src=paths[index];return;}
      img.classList.add('is-missing');
      if(important){missingAssets.add(file);showErrors(root);}
    };
    img.addEventListener('error',next);
    img.addEventListener('load',()=>{
      if(!img.isConnected)return;
      if(important){missingAssets.delete(file);showErrors(root);}
      if(important && img.closest('.witch-doll--full')){
        inspectLayer(img,file,img.dataset.layerRole,root);
      }
    });
    if(img.complete){
      if(img.naturalWidth) {
        if(important && img.closest('.witch-doll--full'))inspectLayer(img,file,img.dataset.layerRole,root);
      }else if(img.src){next();}
    }
  }
  function loadEyeMask(spot,root){
    const file=spot.dataset.eyeAsset;
    const paths=pathsFor(file);let index=0;
    const test=new Image();
    test.onload=()=>{
      if(!spot.isConnected)return;
      missingAssets.delete(file);
      spot.style.setProperty('--eye-mask',`url("${paths[index]}")`);
      spot.style.setProperty('--eye-tint',spot.dataset.eyeColor);
      spot.classList.add('is-ready');
      showErrors(root);
    };
    test.onerror=()=>{
      if(++index<paths.length){test.src=paths[index];return;}
      if(!spot.isConnected)return;
      missingAssets.add(file);showErrors(root);
    };
    if(paths.length)test.src=paths[0];
  }
  function hydrate(root=document){
    missingAssets.clear();
    invalidAssets.clear();
    root.querySelectorAll('.witch-doll-layer[data-asset-name] img, .witch-editor-option-art img[data-asset-name]').forEach(img=>{
      const file=img.closest('[data-asset-name]')?.dataset.assetName||img.dataset.assetName;
      retryImage(img,file,root,!img.closest('.witch-editor-option-art'));
    });
    root.querySelectorAll('.witch-doll-eye-tint').forEach(el=>loadEyeMask(el,root));
  }
  window.WitchEditor=Object.freeze({
    CATEGORIES,EYE_PALETTE,loadCatalog,options,option,appearanceFrom,spriteHtml,editorHtml,hydrate,missingAssets,invalidAssets
  });
})();
