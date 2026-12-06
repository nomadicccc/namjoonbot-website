(() => {
'use strict';
const root=document.getElementById('archive'),list=document.getElementById('event-list'),dialog=document.getElementById('art-dialog');
let entries=[];
const categories=document.querySelectorAll('[data-archive-category]');
const questCategory='community-quests';
const number=value=>new Intl.NumberFormat('en-GB').format(value);
const present=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const date=value=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'}).format(new Date(value));
function el(tag,text,cls){const item=document.createElement(tag);if(text!==undefined)item.textContent=text;if(cls)item.className=cls;return item;}
function safeImage(source){if(!source)return '';try{const url=new URL(source,location.href);return url.protocol==='https:'||url.origin===location.origin?url.href:'';}catch{return '';}}
function image(source,alt,cls){
 const img=el('img',undefined,cls);img.alt=alt;img.loading='lazy';img.decoding='async';
 img.addEventListener('error',()=>{const parent=img.parentElement;const fallback=el('span',cls?.includes('badge')?'\u2726':'Preview unavailable',(cls||'')+' image-unavailable');fallback.setAttribute('role','img');fallback.setAttribute('aria-label',alt+' \u2014 preview unavailable');img.replaceWith(fallback);if(parent?.tagName==='BUTTON')parent.disabled=true;},{once:true});
 const src=safeImage(source);if(src)img.src=src;return img;
}
function artwork(item,label=item.name){
 const figure=el('figure',undefined,'art-tile');
 if(!safeImage(item.image)){
  figure.append(el('div','Artwork pending','art-button art-pending'),el('figcaption',label));return figure;
 }
 const button=el('button',undefined,'art-button');button.type='button';button.setAttribute('aria-label','Preview '+label);button.append(image(item.image,label));
 button.addEventListener('click',()=>{const preview=document.getElementById('art-preview');preview.src=safeImage(item.image);preview.alt=label;document.getElementById('art-caption').textContent=label;dialog.showModal();});
 figure.append(button,el('figcaption',label));return figure;
}
function section(title,note){const wrapper=el('section',undefined,'collection-section'),heading=el('div',undefined,'section-title');heading.append(el('h3',title));if(note)heading.append(el('small',note));wrapper.append(heading);return wrapper;}

function contributorSection(event, pending, raffle=false){
 const section=el('section',undefined,'contributors');
 const heading=el('div',undefined,'section-title');
 const limit=raffle?3:(event.topContributorLimit||5);
 const title=raffle?'Raffle Winners':'Top '+limit+' Contributors';
 heading.append(el('h3',title));
 const entries=raffle?event.raffleWinners:event.topContributors;
 const players=(entries||[]).filter(player=>player.displayName?.trim()).slice(0,limit);
 const ready=!pending&&players.length>0;
 heading.append(el('small',ready?'Final standings':'Final standings pending'));
 section.append(heading);
 if(!ready){section.append(el('p',raffle?'Raffle results will appear here once the draw is confirmed.':'The top contributors will appear here once earning closes and the results are confirmed.','contributors-pending'));return section;}
 const board=el(raffle?'ul':'ol',undefined,'contributors-board');
 board.setAttribute('aria-label',title);
 players.forEach((player,index)=>{
  const row=el('li',undefined,'contributor');
  if(!raffle)row.append(el('span','#'+(index+1),'contributor-rank'));
  const name=player.displayName;
  const portrait=el('span',undefined,'contributor-avatar');
  const initials=el('span',Array.from(name)[0].toLocaleUpperCase(),'contributor-initial');
  portrait.append(initials);
  const src=safeImage(player.avatar);
  if(src){const avatar=el('img');avatar.alt='';avatar.loading='lazy';avatar.decoding='async';avatar.width=28;avatar.height=28;avatar.src=src;avatar.addEventListener('error',()=>avatar.remove(),{once:true});portrait.append(avatar);}
  const info=el('div',undefined,'contributor-info');
  const label=el('bdi',name,'contributor-name');
  const score=el('span',present(player.contributed)?number(player.contributed)+' '+event.quest.unit:'Total pending','contributor-score');
  info.append(label,score);row.append(portrait,info);board.append(row);
 });
 section.append(board);return section;
}

function renderLaunchRewards(event, article){
 const tasks=section('Launch tasks & rewards'),list=el('dl',undefined,'launch-tasks');
 event.tasks.forEach(({task,reward})=>{
  const item=el('div');
  item.append(el('dt',task),el('dd',reward));
  list.append(item);
 });
 tasks.append(list);
 article.append(tasks);
 return article;
}

function render(event){
 const pending=!['spending','final'].includes(event.status),article=el('article',undefined,'event-detail');article.dataset.theme=event.theme||'default';
 const hero=el('div',undefined,'event-hero'),top=el('div',undefined,'hero-top');
 top.append(el('span',event.edition,'season-label'),el('span',event.status==='draft'?'Archive preview':event.status==='spending'?'Earning ended \u00b7 Shop open':pending?'Final results pending':'Archived','status-pill'));
 const identity=el('div',undefined,'event-identity'),copy=el('div');copy.append(el('h2',event.name),el('p',event.description,'event-description'));identity.append(image(event.badge,event.edition+' badge','hero-badge'),copy);
 const dates=el('div',undefined,'event-dates');
 if(event.tasks)dates.append(el('span',date(event.startsAt)+' \u2013 '+date(event.endsAt)+' \u00b7 KST'));
 else dates.append(el('span','Earning: '+date(event.startsAt)+' \u2013 '+date(event.earningEndsAt)+' \u00b7 KST'),el('span','Shop closes: '+date(event.shopEndsAt)+' \u00b7 KST'));
 if(event.openingEndsAt)dates.append(el('span','Gift opening closes: '+date(event.openingEndsAt)+' \u00b7 KST'));
 if(event.tasks){
  article.classList.add('launch-recap');
  const layout=el('div',undefined,'launch-hero-layout'),overview=el('div',undefined,'launch-overview');
  overview.append(identity,dates);
  if(present(event.participants)){
   const stats=el('dl',undefined,'launch-participants');
   stats.append(el('dt','Participants'),el('dd',number(event.participants)));
   overview.append(stats);
  }
  layout.append(overview,artwork(event.banner));
  hero.append(top,layout);
  article.append(hero);
  return renderLaunchRewards(event,article);
 }
 hero.append(top,identity,dates);article.append(hero);
 const stats=el('dl',undefined,'stats'),days=Math.round((Date.parse(event.earningEndsAt)-Date.parse(event.startsAt))/86400000);
 const contribution=event.quest.action==='sent'?['Presents Sent',event.quest.total]:['Candy Earned',event.candyEarned];
 for(const [label,value] of [['Earning Period',days+' days'],['Participants',pending?null:event.participants],[contribution[0],pending?null:contribution[1]],['Event Cards Collected',pending?null:event.cardsCollected]]){
  const item=el('div',undefined,'stat'),known=typeof value==='string'||present(value);item.append(el('dt',label),el('dd',known?(typeof value==='number'?number(value):value):(label==='Event Cards Collected'&&event.status==='spending'?'After shop closes':'Results pending'),known?'':'pending'));stats.append(item);
 }article.append(stats);
 if(event.status==='spending')article.append(el('p','Earning and leaderboard positions are final. Event cards collected will be confirmed after the season closes.','quest-note'));
 const quest=el('section',undefined,'quest'),heading=el('div',undefined,'section-title');heading.append(el('h3',event.quest.name));
 const hasResults=!pending&&present(event.quest.total)&&present(event.quest.goal)&&event.quest.goal>0,percent=hasResults?event.quest.total/event.quest.goal*100:null;
 heading.append(el('span',hasResults?percent.toFixed(1)+'% complete':'Awaiting final total','quest-count'));quest.append(heading);
 if(hasResults){const bar=el('progress');bar.max=100;bar.value=Math.min(100,percent);bar.setAttribute('aria-label',event.name+' community quest completion');quest.append(bar);}
 else{const bar=el('div',undefined,'quest-pending');bar.setAttribute('aria-hidden','true');quest.append(bar);}
 const milestones=el('ul',undefined,'milestones');
 for(const milestone of event.quest.milestones||[]){
  const bonus=event.theme==='winter'&&milestone.percent>100;
  const reached=hasResults&&event.quest.total*100>=event.quest.goal*milestone.percent;
  if(bonus&&event.status!=='draft'&&!reached)continue;
  const row=el('li',undefined,bonus?'bonus-milestone':undefined);
  row.append(el('strong',(reached?'\u2713 ':'')+milestone.percent+'%'),el('span',milestone.reward));
  milestones.append(row);
 }
 quest.append(milestones,el('p',hasResults?number(event.quest.total)+' / '+number(event.quest.goal)+' '+event.quest.unit+' '+(event.quest.action||'earned')+' together.':'The final community total and completion percentage will be saved here after earning closes.','quest-note'));article.append(quest);
 article.append(contributorSection(event,pending));
 if(Object.hasOwn(event,'raffleWinners'))article.append(contributorSection(event,pending,true));
 const cards=section('The Photocards',event.cards.length+' members \u00b7 Event edition'),strip=el('div',undefined,'card-strip');strip.tabIndex=0;strip.setAttribute('role','region');strip.setAttribute('aria-label','Event photocard gallery, scroll for more');event.cards.forEach(card=>strip.append(artwork(card)));cards.append(strip);article.append(cards);
 const banners=section('Profile Banners','A little seasonal colour'),grid=el('div',undefined,'banners');event.banners.forEach(banner=>grid.append(artwork(banner)));banners.append(grid);article.append(banners);
 const extras=el('div',undefined,'extras'),titles=el('section',undefined,'extra-panel'),titleHeading=el('div',undefined,'section-title');titleHeading.append(el('h3','Titles & Badge'));titles.append(titleHeading);
 const chips=el('div',undefined,'title-chips');event.titles.forEach(title=>{const chip=el('span',undefined,'title-chip');chip.append(image(event.badge,''),el('span',title));chips.append(chip);});
 const badge=el('div',undefined,'badge-showcase'),badgeCopy=el('div');badgeCopy.append(el('strong',event.edition+' Badge'),el('p','A keepsake from the season.'));badge.append(image(event.badge,event.edition+' badge'),badgeCopy);titles.append(chips,badge);
 const frames=el('section',undefined,'extra-panel'),frameHeading=el('div',undefined,'section-title');frameHeading.append(el('h3','The Toploader'));frames.append(frameHeading);
 event.frames.forEach(frame=>{const row=el('div',undefined,'frame-showcase'),text=el('div');text.append(el('strong',frame.name),el('p','An exclusive finishing touch for your collection.'));row.append(artwork(frame),text);frames.append(row);});extras.append(titles,frames);article.append(extras);
 if(event.limitedCard){const card=event.limitedCard,limited=el('section',undefined,'limited');if(card.revealed&&safeImage(card.image))limited.append(artwork(card));else{const hidden=el('div',undefined,'unrevealed');hidden.setAttribute('aria-label','OT7 artwork not yet unveiled');hidden.append(el('span','\u2726'),el('small','Unrevealed'));limited.append(hidden);}
 const text=el('div');text.append(el('span','\u2726 Limited edition \u00b7 '+card.editionSize+' copies','edition-pill'),el('h4',card.name),el('p',card.description||(card.revealed?'Exclusive Top 5 reward. Only '+card.editionSize+' copies available.':'A rare keepsake. Artwork will appear here after its official reveal.')));limited.append(text);article.append(limited);}
 article.append(el('p','A look back at what was available this season. Archive previews do not offer purchases or reward claims.','archive-footnote'));return article;
}
function renderCommunityQuest(entry){
 const article=el('article',undefined,'event-detail community-recap');
 const hero=el('div',undefined,'event-hero');
 const top=el('div',undefined,'hero-top');
 top.append(el('span',entry.edition,'season-label'),el('span','Final results','status-pill'));
 const identity=el('div',undefined,'event-identity');
 const copy=el('div');
 copy.append(el('h2',entry.name),el('p',entry.description,'event-description'));
 identity.append(copy);
 hero.append(top,identity,el('p',date(entry.startsAt)+' – '+date(entry.endsAt)+' · KST','event-dates'));
 article.append(hero);

 const percent=entry.total/entry.goal*100;
 const stats=el('dl',undefined,'stats recap-stats');
 for(const [label,value] of [['Qualifying packs opened',number(entry.total)],['Contributors',number(entry.contributors)],['Goal reached',percent.toFixed(1)+'%']]){
  const stat=el('div',undefined,'stat');
  stat.append(el('dt',label),el('dd',value));
  stats.append(stat);
 }
 article.append(stats);

 const panel=el('section',undefined,'quest');
 const heading=el('div',undefined,'section-title');
 heading.append(el('h3','Milestones'),el('small',number(entry.goal)+'-pack goal'));
 panel.append(heading);
 panel.append(window.NamjoonQuestStandings.renderMilestones(entry));
 article.append(panel);
 article.append(window.NamjoonQuestStandings.render(entry.topContributors||[]));
 return article;
}

function fromHash(){
 let id='';
 try{id=decodeURIComponent(location.hash.slice(1));}catch{}
 const match=entries.find(entry=>entry.id===id);
 const isQuest=id===questCategory||match?.category===questCategory;
 const category=isQuest?questCategory:'events';
 const visible=entries.filter(entry=>entry.category===category);
 const selected=match||visible[0];
 categories.forEach(link=>{
  if(link.dataset.archiveCategory===category)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 });
 document.getElementById('event-count').textContent=visible.length+' '+(isQuest?'quest':'event')+(visible.length===1?'':'s');
 list.setAttribute('aria-label',isQuest?'Archived community quests':'Previous events');
 if(list.dataset.category!==category){
  list.dataset.category=category;
  list.replaceChildren();
  const ordered=category==='events'?[...visible].sort((a,b)=>Number(b.theme==='housewarming')-Number(a.theme==='housewarming')):visible;
  ordered.forEach(entry=>{
   const link=el('a',undefined,'event-pill');
   link.href='#'+encodeURIComponent(entry.id);
   link.dataset.entry=entry.id;
   link.dataset.theme=entry.theme||'default';
   const text=el('span',undefined,'pill-text');
   text.append(el('strong',entry.name),el('small',entry.edition));
   if(entry.badge)link.append(image(entry.badge,'','pill-badge'));
   link.append(text,el('span','\u203a','pill-arrow'));
   list.append(link);
  });
 }
 list.querySelectorAll('a').forEach(link=>{
  if(link.dataset.entry===selected?.id)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 });
 root.replaceChildren(selected?(isQuest?renderCommunityQuest(selected):render(selected)):el('p',isQuest?'No community quests have been archived yet.':'No events have been archived yet.','notice'));
 document.title=(selected?selected.name+' \u00b7 ':'')+'Event Archive \u00b7 NamjoonBot';
}
document.getElementById('art-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
fetch('./event-archive.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw new Error('Archive unavailable');return response.json();}).then(data=>{
 const draftId=new URLSearchParams(location.search).get('draft');
 entries=[
  ...data.events.filter(event=>event.status!=='draft'||event.id===draftId).map(event=>({...event,category:'events'})),
  ...(data.communityQuests||[]).map(quest=>({...quest,category:questCategory})),
 ].sort((a,b)=>Date.parse(b.startsAt)-Date.parse(a.startsAt));
 fromHash();
 window.addEventListener('hashchange',()=>{
  if(location.hash!=='#main')fromHash();
 });
}).catch(()=>{root.replaceChildren(el('p','Event memories could not be loaded. Please refresh to try again.','notice'));list.replaceChildren(el('p','Events unavailable','muted'));});
})();
