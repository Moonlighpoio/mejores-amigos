const HEAD_ = ['Nombre','Correo','Aprobación','Recibe','Correo enviado','Preferencias'];
function isOwner_() {
  const email = Session.getActiveUser().getEmail();
  return Boolean(email) && email === DriveApp.getFileById(config_().id).getOwner().getEmail();
}
function openInvitation(invite) {
  if (!secureEq_(invite,config_().invite)) throw new Error('Revisa el código familiar.');
  return familyPhoto(invite);
}
function doGet(event) {
  if (event && event.parameter && event.parameter.admin === '1' && isOwner_()) {
    return HtmlService.createHtmlOutputFromFile('Admin').setTitle('Administrar sorteo');
  }
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Amigo secreto familiar').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function config_() {
  const p = PropertiesService.getScriptProperties();
  const c = {p, id:p.getProperty('SHEET_ID'), invite:p.getProperty('INVITE_CODE'), admin:p.getProperty('ADMIN_PASSWORD')};
  if (!c.id || !c.invite || c.invite.length < 8 || !c.admin || c.admin.length < 16 || c.admin === c.invite)
    throw new Error('Falta configurar la planilla y las dos claves.');
  return c;
}
function locked_(work) {
  const l=LockService.getScriptLock();
  if (!l.tryLock(8000)) throw new Error('Hay otra operación en curso. Intenta de nuevo en unos segundos.');
  try { return work(); } finally { try { SpreadsheetApp.flush(); } finally { l.releaseLock(); } }
}
function sheet_(c) {
  const book=SpreadsheetApp.openById(c.id);
  let s=book.getSheetByName('Amigo secreto');
  if (!s) { s=book.insertSheet('Amigo secreto'); s.appendRow(HEAD_); s.setFrozenRows(1); }
  return s;
}
function secureEq_(a,b) {
  if (typeof a!=='string' || a.length>256) return false;
  let d=a.length^b.length;
  for(let i=0;i<b.length;i++) d |= (a.charCodeAt(i)||0)^b.charCodeAt(i);
  return d===0;
}
function admin_(key) {
  if (!isOwner_()) throw new Error('Acceso restringido al propietario.');
  const c=config_();
  if(!secureEq_(key,c.admin)) throw new Error('Clave de administración incorrecta.');
  return c;
}
function rows_(s) { return s.getLastRow()>1 ? s.getRange(2,1,s.getLastRow()-1,6).getValues():[]; }
function drawn_(r) { return r.some(x=>Boolean(x[3])); }
function status_(r) {
  return {drawn:drawn_(r), people:r.map(x=>({name:x[0],email:x[1],approved:x[2]===true,mail:x[4]||''})), approved:r.filter(x=>x[2]===true).length, sent:r.filter(x=>x[4]==='Enviado').length};
}
function preferences_(items) {
  if (!Array.isArray(items) || items.length!==3) throw new Error('Agrega tres ideas de regalo.');
  return items.map((item,i)=>{
    const description=String(item && item.description || '').trim().replace(/\s+/g,' ');
    const link=String(item && item.link || '').trim();
    if(description.length<3 || description.length>180) throw new Error('Describe la idea '+(i+1)+' en 3 a 180 caracteres.');
    if(link && (link.length>450 || !/^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}(?::[0-9]{1,5})?(?:[/?#][^\s<>]*)?$/i.test(link))) throw new Error('La referencia '+(i+1)+' debe ser un enlace HTTPS válido.');
    return {description,link};
  });
}
function familyPhoto(invite) {
  const c=config_();
  const photo=c.p.getProperty('FAMILY_PHOTO_ID');
  if(!photo || !secureEq_(invite,c.invite)) return '';
  try {
    const file=DriveApp.getFileById(photo), mime=file.getMimeType();
    if(file.getSize()>1200000 || !['image/jpeg','image/png','image/webp'].includes(mime)) return '';
    return 'data:'+mime+';base64,'+Utilities.base64Encode(file.getBlob().getBytes());
  } catch (_) { return ''; }
}
function register(name,email,invite,items) {
  const c=config_();
  if(!secureEq_(invite,c.invite)) throw new Error('Revisa el código de invitación.');
  name=String(name||'').trim().replace(/\s+/g,' ');
  email=String(email||'').trim().toLowerCase();
  if(name.length<2||name.length>70||/^[=+@'-]|[<>]/.test(name)) throw new Error('Escribe tu nombre y apellido (2 a 70 caracteres).');
  if(email.length>160||!/^[a-z0-9][a-z0-9._+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(email)) throw new Error('Revisa el formato del correo.');
  const preferences=preferences_(items);
  return locked_(()=>{
    const s=sheet_(c),r=rows_(s);
    if(drawn_(r)) throw new Error('Las inscripciones están cerradas.');
    if(r.some(x=>x[1]===email)) throw new Error('Ese correo ya está inscrito.');
    if(r.length>=100) throw new Error('Se alcanzó el límite de inscripciones.');
    s.appendRow([name,email,false,'','',JSON.stringify(preferences)]);
    return true;
  });
}
function adminList(key) { const c=admin_(key); return locked_(()=>status_(rows_(sheet_(c)))); }
function approve(key,email,yes) {
  const c=admin_(key);
  return locked_(()=>{
    const s=sheet_(c),r=rows_(s);
    if(drawn_(r)) throw new Error('El sorteo ya está cerrado.');
    const i=r.findIndex(x=>x[1]===email);
    if(i<0||typeof yes!=='boolean') throw new Error('No se encontró la inscripción.');
    s.getRange(i+2,3).setValue(yes); r[i][2]=yes;
    return status_(r);
  });
}
function cycle_(list,rand) {
  if(list.length<3) throw new Error('Se necesitan al menos 3 personas aprobadas.');
  const order=list.slice(), random=rand||Math.random;
  for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  return new Map(order.map((giver,i)=>[giver,order[(i+1)%order.length]]));
}
function draw(key) {
  const c=admin_(key);
  return locked_(()=>{
    const s=sheet_(c),r=rows_(s);
    if(drawn_(r)) throw new Error('El sorteo ya se guardó.');
    const approved=r.filter(x=>x[2]===true).map(x=>x[1]);
    const a=cycle_(approved);
    r.forEach(x=>{x[3]=a.get(x[1])||'';x[4]=x[3]?'Pendiente':'';});
    s.getRange(2,4,r.length,2).setValues(r.map(x=>x.slice(3,5)));
    return status_(r);
  });
}
function sendResults(key) {
  const c=admin_(key);
  return locked_(()=>{
    const s=sheet_(c),r=rows_(s);
    if(!drawn_(r)) throw new Error('Primero guarda el sorteo.');
    let quota=MailApp.getRemainingDailyQuota();
    const people=new Map(r.map(x=>[x[1],x]));
    for(let i=0;i<r.length && quota>0;i++){
      const x=r[i];
      if(!x[3]||x[4]!=='Pendiente') continue;
      if(!people.has(x[3])) throw new Error('No se encontró el destinatario del regalo. Revisa la hoja.');
      const target=people.get(x[3]);
      const ideas=target[5] ? JSON.parse(target[5]).map((p,j)=>(j+1)+'. '+p.description+(p.link?'\n   '+p.link:'')).join('\n') : '';
      const cell=s.getRange(i+2,5);
      cell.setValue('Revisar envío'); SpreadsheetApp.flush();
      try {
        MailApp.sendEmail({to:x[1],subject:'Tu amigo secreto familiar',body:'Hola, '+x[0]+'.\n\nEn el sorteo te tocó hacerle un regalo a '+target[0]+'.\n\n'+(ideas?'Sus ideas de regalo (referencias opcionales):\n'+ideas+'\n\n':'')+'Presupuesto: $25.000 CLP. Nos vemos el 25 de diciembre; ubicación por confirmar, probablemente en Padre Hurtado.\n\n¡Guarda el secreto!',name:'Amigo secreto familiar'});
      } catch (_) { break; }
      cell.setValue('Enviado'); x[4]='Enviado'; quota--;
    }
    return status_(rows_(s));
  });
}
