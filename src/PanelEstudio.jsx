// ============================================================================
// PANEL DEL ESTUDIO — Portal 2027 (Firebase)
// Ruta: /panel  ·  Solo para administradores (colección "admins" en Firestore)
// Versión 1 (09/12/2026): ingreso, bandeja, clientes, casos, novedades y
// solicitudes. Los archivos de clientes quedan para una versión posterior.
// ============================================================================
import React, { useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from './firebase.js';

// ---------------------------------------------------------------------------
// Etapas por materia (confirmadas el 09/12/2026)
// ---------------------------------------------------------------------------
const MATERIAS = {
  sucesion: {
    nombre: 'Sucesión',
    etapas: ['Documentación', 'Inicio del expediente', 'Edictos y citación', 'Declaratoria de herederos', 'Inscripción de bienes'],
  },
  jubilacion: {
    nombre: 'Jubilación',
    etapas: ['Documentación y servicios', 'Presentación ante el organismo', 'Evaluación', 'Resolución', 'Alta y primer cobro'],
  },
  otros: {
    nombre: 'Otros asuntos',
    etapas: ['Análisis y documentación', 'Reclamo o mediación', 'Juicio', 'Sentencia', 'Cierre'],
  },
};

const TIPOS = { documento: 'Documento', consulta: 'Consulta', reunion: 'Pedido de reunión' };
const ESTADOS = { pendiente: 'Pendiente', respondida: 'Respondida', recibida: 'Recibida', observada: 'Observada' };

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const fecha = (ts) => {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  return ts.toDate().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const fechaHora = (ts) => {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  return ts.toDate().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

const mensajeError = (e) => {
  const c = (e && e.code) || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Mail o contraseña incorrectos.';
  if (c.includes('too-many-requests')) return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.';
  if (c.includes('permission-denied')) return 'Sin permiso para esta operación. Revisá las reglas de Firestore.';
  if (c.includes('network')) return 'Sin conexión. Revisá internet y probá de nuevo.';
  return 'Ocurrió un error: ' + (c || (e && e.message) || 'desconocido');
};

// Clases compartidas
const tarjeta = 'bg-[#F7F5F0] border border-[#D9D3C7] rounded-lg';
const input = 'w-full min-h-[44px] px-3 py-2 border border-[#C9C2B4] rounded-md bg-white text-[#0E2A33] text-sm outline-none focus:ring-2 focus:ring-[#C98F6B]';
const etiqueta = 'flex flex-col gap-1.5 text-[13px] font-medium text-[#0E2A33]';
const btnOscuro = 'min-h-[44px] px-5 rounded-md bg-[#0E2A33] text-[#EDEAE3] text-sm font-semibold hover:bg-[#1E4753] disabled:opacity-50 transition-colors';
const btnCobre = 'min-h-[44px] px-5 rounded-md bg-[#C98F6B] text-[#0E2A33] text-sm font-semibold hover:bg-[#DDA982] disabled:opacity-50 transition-colors';
const btnBorde = 'min-h-[44px] px-5 rounded-md border border-[#0E2A33] text-[#0E2A33] text-sm font-semibold hover:bg-[#EFEBE3] disabled:opacity-50 transition-colors';
const titulo = 'font-display font-semibold text-[#0E2A33]';
const rotulo = 'text-xs font-semibold tracking-wider text-[#7A4F35] uppercase';

// ---------------------------------------------------------------------------
// Placa de marca
// ---------------------------------------------------------------------------
const Placa = ({ subtitulo }) => (
  <div className="flex items-center gap-4 border border-[#C98F6B] px-5 py-2">
    <span className="font-display font-medium text-[26px] leading-none text-[#EDEAE3]">Abogado</span>
    <span className="w-px h-5 bg-[#C98F6B]" aria-hidden="true" />
    <span className="text-xs tracking-[0.18em] text-[#9FB0B8]">{subtitulo}</span>
  </div>
);

const Aviso = ({ tipo = 'error', children }) => (
  <p
    role={tipo === 'error' ? 'alert' : 'status'}
    className={
      'text-sm rounded-md px-3 py-2 ' +
      (tipo === 'error' ? 'bg-[#F6E3DC] text-[#7A2E1A]' : 'bg-[#E1ECE8] text-[#1E4753]')
    }
  >
    {children}
  </p>
);

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function PanelEstudio() {
  const [usuario, setUsuario] = useState(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    document.title = 'Panel del estudio';
    const cancelar = onAuthStateChanged(auth, async (u) => {
      setUsuario(u);
      if (u) {
        try {
          const ficha = await getDoc(doc(db, 'admins', u.uid));
          setEsAdmin(ficha.exists());
        } catch {
          setEsAdmin(false);
        }
      } else {
        setEsAdmin(false);
      }
      setCargando(false);
    });
    return cancelar;
  }, []);

  if (cargando) {
    return <div className="min-h-screen bg-[#EDEAE3] flex items-center justify-center text-[#3D5560] font-sans">Cargando…</div>;
  }
  if (!usuario) return <Ingreso />;
  if (!esAdmin) return <NoAutorizado email={usuario.email} />;
  return <Panel />;
}

// ============================================================================
// INGRESO
// ============================================================================
function Ingreso() {
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setEnviando(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), clave);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  const olvide = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Escribí tu mail y volvé a tocar "Olvidé mi contraseña".');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo('Te mandé un mail para crear una contraseña nueva.');
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#EDEAE3] font-sans text-[#0E2A33] flex flex-col">
      <header className="bg-[#0E2A33] px-6 py-8 flex justify-center">
        <Placa subtitulo="PANEL DEL ESTUDIO" />
      </header>
      <main className="flex-1 flex items-start justify-center px-4 py-12">
        <form onSubmit={entrar} className={tarjeta + ' w-full max-w-sm p-8 flex flex-col gap-4'}>
          <h1 className={titulo + ' text-3xl'}>Ingresar</h1>
          <label className={etiqueta}>
            Mail
            <input type="email" autoComplete="username" className={input} value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className={etiqueta}>
            Contraseña
            <input type="password" autoComplete="current-password" className={input} value={clave} onChange={(e) => setClave(e.target.value)} required />
          </label>
          {error && <Aviso>{error}</Aviso>}
          {info && <Aviso tipo="ok">{info}</Aviso>}
          <button type="submit" className={btnOscuro} disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
          <button type="button" onClick={olvide} className="text-sm text-[#7A4F35] hover:text-[#0E2A33] self-start py-2">
            Olvidé mi contraseña
          </button>
        </form>
      </main>
    </div>
  );
}

function NoAutorizado({ email }) {
  return (
    <div className="min-h-screen bg-[#EDEAE3] font-sans text-[#0E2A33] flex flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className={titulo + ' text-3xl'}>Acceso restringido</h1>
      <p className="text-sm text-[#3D5560] max-w-md">
        La cuenta {email} no tiene permiso para el panel del estudio.
      </p>
      <button type="button" className={btnBorde} onClick={() => signOut(auth)}>Salir</button>
    </div>
  );
}

// ============================================================================
// PANEL (administrador)
// ============================================================================
function Panel() {
  const [vista, setVista] = useState('bandeja'); // bandeja | clientes | nuevoCliente | nuevoCaso | caso
  const [clientes, setClientes] = useState([]);
  const [casos, setCasos] = useState([]);
  const [pendientes, setPendientes] = useState([]); // solicitudes con estado "pendiente"
  const [casoAbierto, setCasoAbierto] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [snapClientes, snapCasos] = await Promise.all([
        getDocs(collection(db, 'clientes')),
        getDocs(collection(db, 'casos')),
      ]);
      const listaClientes = snapClientes.docs.map((d) => ({ id: d.id, ...d.data() }));
      const listaCasos = snapCasos.docs.map((d) => ({ id: d.id, ...d.data() }));
      listaClientes.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'));
      listaCasos.sort((a, b) => (a.codigo || '').localeCompare(b.codigo || '', 'es'));

      // Con pocos casos alcanza con revisar cada uno.
      const porCaso = await Promise.all(
        listaCasos.map(async (c) => {
          const s = await getDocs(query(collection(db, 'casos', c.id, 'solicitudes'), where('estado', '==', 'pendiente')));
          return s.docs.map((d) => ({ id: d.id, casoId: c.id, ...d.data() }));
        })
      );
      const todas = porCaso.flat();
      todas.sort((a, b) => ((b.creada && b.creada.seconds) || 0) - ((a.creada && a.creada.seconds) || 0));

      setClientes(listaClientes);
      setCasos(listaCasos);
      setPendientes(todas);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const abrirCaso = (casoId) => {
    setCasoAbierto(casoId);
    setVista('caso');
  };

  const nombreCliente = (uid) => {
    const c = clientes.find((x) => x.id === uid);
    return c ? c.nombre : 'Cliente sin ficha';
  };
  const casoPorId = (id) => casos.find((c) => c.id === id);

  const navLink = (clave, texto) => {
    const activo = vista === clave || (clave === 'clientes' && ['nuevoCliente', 'nuevoCaso', 'caso'].includes(vista));
    return (
      <button
        type="button"
        onClick={() => setVista(clave)}
        className={'text-sm pb-1 border-b-2 ' + (activo ? 'text-[#EDEAE3] border-[#C98F6B]' : 'text-[#B9C6CC] border-transparent hover:text-[#EDEAE3]')}
      >
        {texto}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#EDEAE3] font-sans text-[#0E2A33]">
      <header className="bg-[#0E2A33] px-6 sm:px-8 py-4">
        <div className="max-w-[1180px] mx-auto flex flex-wrap gap-4 items-center justify-between">
          <Placa subtitulo="PANEL DEL ESTUDIO" />
          <nav className="flex flex-wrap items-center gap-6">
            {navLink('bandeja', 'Bandeja')}
            {navLink('clientes', 'Clientes y casos')}
            <button type="button" onClick={() => signOut(auth)} className="text-sm text-[#DDA982] hover:text-[#EDEAE3] pb-1">
              Salir
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-[1180px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
        {error && <Aviso>{error}</Aviso>}
        {cargando && <p className="text-sm text-[#3D5560]">Actualizando datos…</p>}

        {vista === 'bandeja' && (
          <Bandeja
            clientes={clientes}
            pendientes={pendientes}
            casoPorId={casoPorId}
            nombreCliente={nombreCliente}
            abrirCaso={abrirCaso}
            recargar={recargar}
          />
        )}

        {vista === 'clientes' && (
          <ClientesYCasos
            clientes={clientes}
            casos={casos}
            abrirCaso={abrirCaso}
            nuevoCliente={() => setVista('nuevoCliente')}
            nuevoCaso={() => setVista('nuevoCaso')}
          />
        )}

        {vista === 'nuevoCliente' && (
          <NuevoCliente
            volver={() => setVista('clientes')}
            alGuardar={async () => {
              await recargar();
            }}
          />
        )}

        {vista === 'nuevoCaso' && (
          <NuevoCaso
            clientes={clientes}
            volver={() => setVista('clientes')}
            alGuardar={async (id) => {
              await recargar();
              abrirCaso(id);
            }}
          />
        )}

        {vista === 'caso' && casoAbierto && casoPorId(casoAbierto) && (
          <CasoDetalle
            caso={casoPorId(casoAbierto)}
            cliente={clientes.find((c) => c.id === casoPorId(casoAbierto).clienteUid)}
            volver={() => setVista('clientes')}
            recargar={recargar}
          />
        )}
      </main>
    </div>
  );
}

// ============================================================================
// BANDEJA
// ============================================================================
function Bandeja({ clientes, pendientes, casoPorId, nombreCliente, abrirCaso, recargar }) {
  const delCliente = pendientes.filter((s) => s.origen === 'cliente');
  const delEstudio = pendientes.filter((s) => s.origen === 'estudio');
  const conAcceso = clientes.filter((c) => c.activo !== false).length;

  const Indicador = ({ texto, valor, oscuro }) => (
    <div className={oscuro ? 'bg-[#0E2A33] text-[#EDEAE3] rounded-lg px-6 py-5' : tarjeta + ' px-6 py-5'}>
      <p className={'text-[13px] mb-1 ' + (oscuro ? 'text-[#B9C6CC]' : 'text-[#3D5560]')}>{texto}</p>
      <p className="font-display font-semibold text-[44px] leading-none">{valor}</p>
    </div>
  );

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Indicador texto="Solicitudes sin responder" valor={delCliente.length} oscuro />
        <Indicador texto="Documentos pedidos sin recibir" valor={delEstudio.length} />
        <Indicador texto="Clientes con acceso" valor={conAcceso} />
      </div>

      <div className="flex flex-wrap gap-7 items-start">
        <section className={tarjeta + ' flex-[999_1_560px] min-w-0 p-7'}>
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
            <div>
              <h1 className={titulo + ' text-[30px]'}>Bandeja de solicitudes</h1>
              <p className="text-[13px] text-[#3D5560]">Lo que llegó antes de las 14 hs se responde hoy.</p>
            </div>
            <button type="button" onClick={recargar} className="text-sm text-[#7A4F35] hover:text-[#0E2A33] py-2">Actualizar</button>
          </div>

          {delCliente.length === 0 && <p className="text-sm text-[#3D5560] border-t border-[#E2DDD2] pt-4">No hay solicitudes pendientes.</p>}

          {delCliente.map((s) => {
            const caso = casoPorId(s.casoId);
            return (
              <article key={s.casoId + s.id} className="flex flex-wrap gap-4 items-center py-4 border-t border-[#E2DDD2]">
                <div className="flex-[1_1_300px] min-w-0 flex flex-col gap-1">
                  <p className="text-xs font-semibold tracking-wide text-[#7A4F35] uppercase">
                    {TIPOS[s.tipo] || s.tipo} · {caso ? caso.codigo : ''}
                  </p>
                  <p className="text-[15px] font-medium break-words">{s.texto}</p>
                  <p className="text-[13px] text-[#3D5560]">
                    {fechaHora(s.creada)} · {caso ? caso.titulo : ''} · {caso ? nombreCliente(caso.clienteUid) : ''}
                  </p>
                </div>
                <button type="button" className={btnOscuro} onClick={() => abrirCaso(s.casoId)}>Abrir caso</button>
              </article>
            );
          })}
        </section>

        <aside className={tarjeta + ' flex-[1_1_320px] min-w-0 p-6'}>
          <h2 className={titulo + ' text-2xl mb-3'}>Pedidos pendientes</h2>
          {delEstudio.length === 0 && <p className="text-sm text-[#3D5560]">No hay documentos pedidos sin recibir.</p>}
          <ul className="flex flex-col gap-3 text-sm">
            {delEstudio.map((s) => {
              const caso = casoPorId(s.casoId);
              return (
                <li key={s.casoId + s.id}>
                  <button type="button" onClick={() => abrirCaso(s.casoId)} className="w-full text-left flex justify-between gap-3 hover:text-[#7A4F35] py-1">
                    <span className="min-w-0 break-words">{s.texto} · {caso ? nombreCliente(caso.clienteUid) : ''}</span>
                    <span className="text-[#3D5560] whitespace-nowrap">{fecha(s.creada)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </>
  );
}

// ============================================================================
// CLIENTES Y CASOS
// ============================================================================
function ClientesYCasos({ clientes, casos, abrirCaso, nuevoCliente, nuevoCaso }) {
  return (
    <section className={tarjeta + ' p-7'}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className={titulo + ' text-[30px]'}>Clientes y casos</h1>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={btnBorde} onClick={nuevoCliente}>Nuevo cliente</button>
          <button type="button" className={btnOscuro} onClick={nuevoCaso} disabled={clientes.length === 0}>Nuevo caso</button>
        </div>
      </div>

      {clientes.length === 0 && (
        <p className="text-sm text-[#3D5560]">Todavía no hay clientes cargados. Empezá por "Nuevo cliente".</p>
      )}

      <div className="flex flex-col">
        {clientes.map((cl) => {
          const susCasos = casos.filter((c) => c.clienteUid === cl.id);
          return (
            <div key={cl.id} className="py-4 border-t border-[#E2DDD2] flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="text-[15px] font-semibold">{cl.nombre}</p>
                <p className="text-[13px] text-[#3D5560]">{cl.email}{cl.telefono ? ' · ' + cl.telefono : ''}</p>
                {cl.activo === false && <span className="text-xs text-[#7A2E1A]">Acceso deshabilitado</span>}
              </div>
              {susCasos.length === 0 && <p className="text-[13px] text-[#5A6B72]">Sin casos.</p>}
              <div className="flex flex-wrap gap-2">
                {susCasos.map((c) => {
                  const etapas = c.etapas || [];
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => abrirCaso(c.id)}
                      className="text-left bg-[#EFEBE3] hover:bg-[#E6E0D4] rounded-md px-4 py-3 min-h-[44px]"
                    >
                      <span className="block text-xs font-semibold text-[#7A4F35]">{c.codigo}{c.estado === 'cerrado' ? ' · CERRADO' : ''}</span>
                      <span className="block text-sm font-medium">{c.titulo}</span>
                      <span className="block text-xs text-[#3D5560]">Etapa {(c.etapa || 0) + 1} de {etapas.length}: {etapas[c.etapa || 0] || '—'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ============================================================================
// NUEVO CLIENTE
// ============================================================================
function NuevoCliente({ volver, alGuardar }) {
  const [f, setF] = useState({ uid: '', nombre: '', dni: '', email: '', telefono: '' });
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);
  const [invitado, setInvitado] = useState(false);
  const [trabajando, setTrabajando] = useState(false);

  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    const uid = f.uid.trim();
    if (!uid || !f.nombre.trim() || !f.email.trim()) {
      setError('Completá UID, nombre y mail.');
      return;
    }
    setTrabajando(true);
    try {
      const existe = await getDoc(doc(db, 'clientes', uid));
      if (existe.exists()) {
        setError('Ya hay un cliente cargado con ese UID.');
        setTrabajando(false);
        return;
      }
      await setDoc(doc(db, 'clientes', uid), {
        nombre: f.nombre.trim(),
        dni: f.dni.trim(),
        email: f.email.trim().toLowerCase(),
        telefono: f.telefono.trim(),
        activo: true,
        creado: serverTimestamp(),
      });
      setGuardado(true);
      await alGuardar();
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setTrabajando(false);
    }
  };

  const invitar = async () => {
    setError('');
    setTrabajando(true);
    try {
      await sendPasswordResetEmail(auth, f.email.trim().toLowerCase(), { url: window.location.origin + '/' });
      await updateDoc(doc(db, 'clientes', f.uid.trim()), { invitado: serverTimestamp() });
      setInvitado(true);
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <section className={tarjeta + ' p-7 max-w-2xl'}>
      <button type="button" onClick={volver} className="text-sm text-[#7A4F35] hover:text-[#0E2A33] mb-3 py-1">← Clientes y casos</button>
      <h1 className={titulo + ' text-[30px] mb-2'}>Nuevo cliente</h1>
      <ol className="text-sm text-[#3D5560] leading-relaxed mb-5 list-decimal pl-5">
        <li>En la consola de Firebase, entrá a Authentication › Usuarios › Agregar usuario. Poné el mail del cliente y una contraseña provisoria cualquiera (no se la mandes).</li>
        <li>Copiá el UID que aparece en la lista y pegalo acá abajo con sus datos.</li>
        <li>Guardá y tocá "Enviar invitación": le llega el mail para crear su propia contraseña.</li>
      </ol>

      {!guardado ? (
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <label className={etiqueta}>UID (de Firebase Authentication) *<input className={input} {...campo('uid')} /></label>
          <label className={etiqueta}>Nombre y apellido *<input className={input} {...campo('nombre')} /></label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className={etiqueta}>DNI<input className={input} {...campo('dni')} /></label>
            <label className={etiqueta}>Teléfono<input className={input} placeholder="+54 9 221 ..." {...campo('telefono')} /></label>
          </div>
          <label className={etiqueta}>Mail (el mismo que cargaste en Firebase) *<input type="email" className={input} {...campo('email')} /></label>
          {error && <Aviso>{error}</Aviso>}
          <button type="submit" className={btnOscuro + ' self-start'} disabled={trabajando}>{trabajando ? 'Guardando…' : 'Guardar cliente'}</button>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <Aviso tipo="ok">Cliente guardado: {f.nombre}.</Aviso>
          <p className="text-sm text-[#3D5560]">
            Antes de enviar la invitación, avisale por WhatsApp que le va a llegar un mail del estudio para crear su contraseña.
          </p>
          {error && <Aviso>{error}</Aviso>}
          {invitado ? (
            <Aviso tipo="ok">Invitación enviada a {f.email}. El enlace vence en un tiempo limitado: si no le llega o se vence, volvé a enviarla desde acá.</Aviso>
          ) : (
            <button type="button" className={btnCobre + ' self-start'} onClick={invitar} disabled={trabajando}>
              {trabajando ? 'Enviando…' : 'Enviar invitación'}
            </button>
          )}
          <button type="button" className={btnBorde + ' self-start'} onClick={volver}>Volver a clientes</button>
        </div>
      )}
    </section>
  );
}

// ============================================================================
// NUEVO CASO
// ============================================================================
function NuevoCaso({ clientes, volver, alGuardar }) {
  const [f, setF] = useState({
    clienteUid: clientes[0] ? clientes[0].id : '',
    codigo: '',
    titulo: '',
    materia: 'sucesion',
    juzgado: '',
    expediente: '',
  });
  const [error, setError] = useState('');
  const [trabajando, setTrabajando] = useState(false);
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.clienteUid || !f.codigo.trim() || !f.titulo.trim()) {
      setError('Completá cliente, código y título.');
      return;
    }
    setTrabajando(true);
    try {
      const ref = await addDoc(collection(db, 'casos'), {
        clienteUid: f.clienteUid,
        codigo: f.codigo.trim().toUpperCase(),
        titulo: f.titulo.trim(),
        materia: f.materia,
        etapas: MATERIAS[f.materia].etapas,
        etapa: 0,
        juzgado: f.juzgado.trim(),
        expediente: f.expediente.trim(),
        estado: 'activo',
        creado: serverTimestamp(),
      });
      await alGuardar(ref.id);
    } catch (err) {
      setError(mensajeError(err));
      setTrabajando(false);
    }
  };

  return (
    <section className={tarjeta + ' p-7 max-w-2xl'}>
      <button type="button" onClick={volver} className="text-sm text-[#7A4F35] hover:text-[#0E2A33] mb-3 py-1">← Clientes y casos</button>
      <h1 className={titulo + ' text-[30px] mb-5'}>Nuevo caso</h1>
      <form onSubmit={guardar} className="flex flex-col gap-4">
        <label className={etiqueta}>
          Cliente *
          <select className={input} {...campo('clienteUid')}>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className={etiqueta}>Código *<input className={input} placeholder="S-2027-001" {...campo('codigo')} /></label>
          <label className={etiqueta}>
            Materia
            <select className={input} {...campo('materia')}>
              {Object.entries(MATERIAS).map(([k, m]) => <option key={k} value={k}>{m.nombre}</option>)}
            </select>
          </label>
        </div>
        <label className={etiqueta}>Título (lo ve el cliente) *<input className={input} placeholder="Sucesión de ..." {...campo('titulo')} /></label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className={etiqueta}>Juzgado u organismo<input className={input} {...campo('juzgado')} /></label>
          <label className={etiqueta}>N.º de expediente<input className={input} {...campo('expediente')} /></label>
        </div>
        <p className="text-[13px] text-[#3D5560]">Etapas: {MATERIAS[f.materia].etapas.join(' · ')}</p>
        {error && <Aviso>{error}</Aviso>}
        <button type="submit" className={btnOscuro + ' self-start'} disabled={trabajando}>{trabajando ? 'Guardando…' : 'Crear caso'}</button>
      </form>
    </section>
  );
}

// ============================================================================
// DETALLE DEL CASO
// ============================================================================
function CasoDetalle({ caso, cliente, volver, recargar }) {
  const [novedades, setNovedades] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [error, setError] = useState('');
  const [trabajando, setTrabajando] = useState(false);

  const [textoNovedad, setTextoNovedad] = useState('');
  const [visible, setVisible] = useState(true);
  const [avanzar, setAvanzar] = useState(false);
  const [textoPedido, setTextoPedido] = useState('');
  const [respuestas, setRespuestas] = useState({});

  const etapas = caso.etapas || [];
  const etapa = caso.etapa || 0;

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [sn, ss] = await Promise.all([
        getDocs(query(collection(db, 'casos', caso.id, 'novedades'), orderBy('fecha', 'desc'))),
        getDocs(query(collection(db, 'casos', caso.id, 'solicitudes'), orderBy('creada', 'desc'))),
      ]);
      setNovedades(sn.docs.map((d) => ({ id: d.id, ...d.data() })));
      setSolicitudes(ss.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (e) {
      setError(mensajeError(e));
    }
  }, [caso.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const ejecutar = async (accion) => {
    setError('');
    setTrabajando(true);
    try {
      await accion();
      await Promise.all([cargar(), recargar()]);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setTrabajando(false);
    }
  };

  const publicarNovedad = (e) => {
    e.preventDefault();
    if (!textoNovedad.trim()) return;
    ejecutar(async () => {
      await addDoc(collection(db, 'casos', caso.id, 'novedades'), {
        fecha: serverTimestamp(),
        texto: textoNovedad.trim(),
        visible,
      });
      if (avanzar && etapa < etapas.length - 1) {
        await updateDoc(doc(db, 'casos', caso.id), { etapa: etapa + 1 });
      }
      setTextoNovedad('');
      setAvanzar(false);
      setVisible(true);
    });
  };

  const cambiarEtapa = (i) => {
    if (i === etapa) return;
    if (!window.confirm('¿Pasar el caso a la etapa "' + etapas[i] + '"? El cliente lo va a ver.')) return;
    ejecutar(() => updateDoc(doc(db, 'casos', caso.id), { etapa: i }));
  };

  const pedirDocumento = (e) => {
    e.preventDefault();
    if (!textoPedido.trim()) return;
    ejecutar(async () => {
      await addDoc(collection(db, 'casos', caso.id, 'solicitudes'), {
        origen: 'estudio',
        tipo: 'documento',
        texto: textoPedido.trim(),
        estado: 'pendiente',
        creada: serverTimestamp(),
      });
      setTextoPedido('');
    });
  };

  const resolver = (s, estado) =>
    ejecutar(async () => {
      const datos = { estado, respondida: serverTimestamp() };
      const r = (respuestas[s.id] || '').trim();
      if (r) datos.respuesta = r;
      await updateDoc(doc(db, 'casos', caso.id, 'solicitudes', s.id), datos);
      setRespuestas({ ...respuestas, [s.id]: '' });
    });

  const cambiarEstadoCaso = () => {
    const nuevo = caso.estado === 'cerrado' ? 'activo' : 'cerrado';
    if (!window.confirm(nuevo === 'cerrado' ? '¿Marcar el caso como cerrado?' : '¿Reabrir el caso?')) return;
    ejecutar(() => updateDoc(doc(db, 'casos', caso.id), { estado: nuevo }));
  };

  return (
    <div className="flex flex-col gap-6">
      <button type="button" onClick={volver} className="text-sm text-[#7A4F35] hover:text-[#0E2A33] self-start py-1">← Clientes y casos</button>
      {error && <Aviso>{error}</Aviso>}

      {/* Encabezado y etapas */}
      <section className={tarjeta + ' p-8'}>
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <p className={rotulo + ' mb-2'}>{caso.codigo} · {(MATERIAS[caso.materia] || {}).nombre || caso.materia}{caso.estado === 'cerrado' ? ' · CERRADO' : ''}</p>
            <h1 className={titulo + ' text-[38px] leading-tight mb-1'}>{caso.titulo}</h1>
            <p className="text-sm text-[#3D5560]">
              {cliente ? cliente.nombre : 'Cliente sin ficha'}
              {caso.juzgado ? ' · ' + caso.juzgado : ''}
              {caso.expediente ? ' · Expte. ' + caso.expediente : ''}
            </p>
          </div>
          <button type="button" className={btnBorde + ' self-start'} onClick={cambiarEstadoCaso} disabled={trabajando}>
            {caso.estado === 'cerrado' ? 'Reabrir caso' : 'Cerrar caso'}
          </button>
        </div>

        <ol className="list-none m-0 p-0 grid gap-2 mt-7" style={{ gridTemplateColumns: 'repeat(' + Math.max(etapas.length, 1) + ', minmax(0, 1fr))' }}>
          {etapas.map((nombre, i) => {
            const hecho = i < etapa;
            const actual = i === etapa;
            return (
              <li key={nombre}>
                <button type="button" onClick={() => cambiarEtapa(i)} disabled={trabajando} className="w-full text-left flex flex-col gap-2 py-1 group" title="Pasar a esta etapa">
                  <span className={'h-1 rounded ' + (hecho ? 'bg-[#1E4753]' : actual ? 'bg-[#C98F6B]' : 'bg-[#D9D3C7] group-hover:bg-[#C9C2B4]')} />
                  <span className={'text-xs ' + (actual ? 'text-[#7A4F35] font-semibold' : 'text-[#3D5560]')}>
                    {i + 1}{hecho ? ' · Hecho' : actual ? ' · En curso' : ''}
                  </span>
                  <span className={'text-sm ' + (actual ? 'font-semibold' : hecho ? 'font-medium' : 'text-[#3D5560]')}>{nombre}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="text-xs text-[#5A6B72] mt-3">Tocá una etapa para mover el caso.</p>
      </section>

      <div className="flex flex-wrap gap-7 items-start">
        {/* Novedades */}
        <section className={tarjeta + ' flex-[999_1_560px] min-w-0 p-7 flex flex-col gap-5'}>
          <h2 className={titulo + ' text-[26px]'}>Novedades</h2>
          <form onSubmit={publicarNovedad} className="flex flex-col gap-3 bg-[#EFEBE3] rounded-md p-4">
            <label className={etiqueta}>
              Nueva novedad
              <textarea rows={3} className={input + ' resize-y'} value={textoNovedad} onChange={(e) => setTextoNovedad(e.target.value)} placeholder="Escribila como la va a leer el cliente." />
            </label>
            <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Visible para el cliente (si no, queda como nota interna)</label>
            {etapa < etapas.length - 1 && (
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={avanzar} onChange={(e) => setAvanzar(e.target.checked)} /> Avanzar a "{etapas[etapa + 1]}"</label>
            )}
            <button type="submit" className={btnCobre + ' self-start'} disabled={trabajando || !textoNovedad.trim()}>Publicar novedad</button>
          </form>

          {novedades.length === 0 && <p className="text-sm text-[#3D5560]">Todavía no hay novedades.</p>}
          <div className="flex flex-col">
            {novedades.map((n) => (
              <article key={n.id} className="flex gap-6 py-4 border-t border-[#E2DDD2]">
                <time className="flex-[0_0_96px] text-[13px] text-[#3D5560] pt-0.5">{fecha(n.fecha)}</time>
                <div className="min-w-0 flex flex-col gap-1">
                  <p className="text-[15px] whitespace-pre-line break-words">{n.texto}</p>
                  {!n.visible && <span className="text-xs font-semibold text-[#7A4F35]">Nota interna · el cliente no la ve</span>}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Solicitudes */}
        <aside className="flex-[1_1_340px] min-w-0 flex flex-col gap-6">
          <form onSubmit={pedirDocumento} className="bg-[#0E2A33] rounded-lg p-6 text-[#EDEAE3] flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-wider text-[#DDA982] uppercase">Pedir documento al cliente</p>
            <label className="flex flex-col gap-1.5 text-[13px] font-medium">
              Qué necesitás
              <input className={input} value={textoPedido} onChange={(e) => setTextoPedido(e.target.value)} placeholder="Partida de defunción legalizada" />
            </label>
            <button type="submit" className={btnCobre} disabled={trabajando || !textoPedido.trim()}>Pedir</button>
          </form>

          <section className={tarjeta + ' p-6 flex flex-col gap-4'}>
            <h2 className={titulo + ' text-2xl'}>Solicitudes</h2>
            {solicitudes.length === 0 && <p className="text-sm text-[#3D5560]">No hay solicitudes.</p>}
            {solicitudes.map((s) => (
              <div key={s.id} className="border-t border-[#E2DDD2] pt-4 flex flex-col gap-2">
                <p className="text-xs font-semibold tracking-wide text-[#7A4F35] uppercase">
                  {s.origen === 'estudio' ? 'Pedido del estudio' : TIPOS[s.tipo] || s.tipo} · {ESTADOS[s.estado] || s.estado}
                </p>
                <p className="text-sm font-medium break-words whitespace-pre-line">{s.texto}</p>
                <p className="text-xs text-[#3D5560]">{fechaHora(s.creada)}{s.respondida ? ' · resuelta ' + fecha(s.respondida) : ''}</p>
                {s.respuesta && <p className="text-sm text-[#1E4753] whitespace-pre-line break-words">Respuesta: {s.respuesta}</p>}

                {s.estado === 'pendiente' && (
                  <div className="flex flex-col gap-2">
                    <textarea
                      rows={2}
                      className={input + ' resize-y'}
                      placeholder={s.origen === 'estudio' ? 'Comentario (opcional)' : 'Respuesta para el cliente'}
                      value={respuestas[s.id] || ''}
                      onChange={(e) => setRespuestas({ ...respuestas, [s.id]: e.target.value })}
                    />
                    <div className="flex flex-wrap gap-2">
                      {s.tipo === 'documento' ? (
                        <>
                          <button type="button" className={btnOscuro} onClick={() => resolver(s, 'recibida')} disabled={trabajando}>Recibido</button>
                          <button type="button" className={btnBorde} onClick={() => resolver(s, 'observada')} disabled={trabajando}>Observar</button>
                        </>
                      ) : (
                        <button type="button" className={btnOscuro} onClick={() => resolver(s, 'respondida')} disabled={trabajando || !(respuestas[s.id] || '').trim()}>Responder</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
