/* Liga a app ao Firebase com a mesma interface que a app já usa (db e user).
   - Qualquer visitante entra como anónimo e pode ENVIAR propostas.
   - Só quem estiver na coleção "admins" (moderadores) vê o separador Moderar e pode aprovar. */
(function () {
  const cfg = window.FIREBASE_CONFIG;
  const ready = (async () => {
    if (!window.firebase || !cfg || /COLA_AQUI|O-TEU/.test(cfg.apiKey + cfg.projectId)) return null;
    firebase.initializeApp(cfg);
    const auth = firebase.auth(), fs = firebase.firestore();
    if (!auth.currentUser) { try { await auth.signInAnonymously(); } catch (e) { } }
    await new Promise(r => { const u = auth.onAuthStateChanged(() => { u(); r(); }); });
    let admin = false;
    try { if (auth.currentUser && !auth.currentUser.isAnonymous) admin = (await fs.doc('admins/' + auth.currentUser.uid).get()).exists; } catch (e) { }
    if (location.hash === '#moderar' && !admin) askLogin(auth);
    const wrapErr = e => { const x = new Error(e && e.message); x.code = e && e.code === 'permission-denied' ? 'invalid_argument' : (e && e.code); return x; };
    const doc = path => ({
      set: d => fs.doc(path).set(d).catch(e => { throw wrapErr(e); }),
      update: d => fs.doc(path).update(d).catch(e => { throw wrapErr(e); })
    });
    const collection = path => ({
      add: d => fs.collection(path).add(d).catch(e => { throw wrapErr(e); }),
      onSnapshot: (ok, err) => fs.collection(path).onSnapshot(s => ok({ docs: s.docs.map(x => ({ id: x.id, data: () => x.data() })) }), err)
    });
    return {
      db: { doc, collection },
      user: { canEdit: async () => admin, isOwner: async () => admin }
    };
  })();
  function askLogin(auth) {
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;inset:0;background:#000a;display:grid;place-items:center;z-index:99';
    b.innerHTML = '<form style="background:#fff;color:#111;padding:20px;border-radius:12px;display:grid;gap:10px;width:min(320px,90vw)"><b>Entrar como moderador</b><input id="mEmail" type="email" placeholder="Email" required><input id="mPass" type="password" placeholder="Palavra-passe" required><button>Entrar</button><small id="mErr"></small></form>';
    b.querySelector('form').onsubmit = async ev => {
      ev.preventDefault();
      try { await auth.signInWithEmailAndPassword(b.querySelector('#mEmail').value, b.querySelector('#mPass').value); location.reload(); }
      catch (e) { b.querySelector('#mErr').textContent = 'Não foi possível entrar.'; }
    };
    document.body.appendChild(b);
  }
  window.claude = { use: async name => { const r = await ready; if (!r) return null; return r[name] || null; } };
})();
