/* Domus Salud · Videollamadas. JWT emitido por Vercel, sala LiveKit y cupos Supabase.
 * El desenfoque se procesa en el navegador ANTES de enviarse por LiveKit; nunca es un filtro CSS.
 */
(() => {
  'use strict';
  const overlay = document.querySelector('[data-video-call]');
  if (!overlay) return;
  const $ = (selector) => overlay.querySelector(selector);
  const workspace = $('[data-video-workspace]');
  const grid = $('[data-video-call-grid]');
  const stage = $('[data-video-stage]');
  const stageGrid = $('[data-video-stage-grid]');
  const audioHost = $('[data-video-audio-host]');
  const fullscreen = $('[data-video-fullscreen]');
  const status = $('[data-video-call-status]');
  const mic = $('[data-video-mic]');
  const camera = $('[data-video-camera]');
  const screen = $('[data-video-screen]');
  const blurButton = $('[data-video-blur]');
  const backgroundsButton = $('[data-video-backgrounds-toggle]');
  const backgroundsPanel = $('[data-video-backgrounds-panel]');
  const backgroundsClose = $('[data-video-backgrounds-close]');
  const backgroundOptions = [...overlay.querySelectorAll('[data-video-background-option]')];
  const devicesButton = $('[data-video-devices-toggle]');
  const devicesPanel = $('[data-video-devices-panel]');
  const input = $('[data-video-audio-input]');
  const output = $('[data-video-audio-output]');
  const deviceMessage = $('[data-video-device-status]');
  let room = null, joining = false, context = null;
  let shareLease = null, shareTimer = null, stoppingShare = false;
  let blurActive = false, blurTrack = null;
  let processorModule = null, backgroundProcessor = null, backgroundTrack = null;
  let backgroundMode = 'none', backgroundSrc = '';
  const tiles = new Map();
  const screenTiles = new Map();
  const remoteCameras = new Map();
  const remoteAudios = new Map();
  const setStatus = (message) => { status.textContent = message; };
  const isScreen = (publication) => publication?.source === window.LivekitClient?.Track?.Source?.ScreenShare;
  const isCamera = (publication) => publication?.source === window.LivekitClient?.Track?.Source?.Camera;

  function tile(identity, name) {
    if (tiles.has(identity)) return tiles.get(identity);
    const node = document.createElement('div'); node.className = 'video-call-tile';
    const media = document.createElement('div'); media.className = 'video-call-media';
    const caption = document.createElement('span'); caption.textContent = name || 'Participante';
    node.append(media, caption); grid.append(node); tiles.set(identity, node);
    return node;
  }
  function refreshStage() {
    const count = screenTiles.size;
    stage.hidden = count === 0;
    workspace.dataset.sharing = count ? 'true' : 'false';
    stageGrid.dataset.count = String(Math.min(count, 2));
    fullscreen.disabled = count === 0;
    if (!count && stage.classList.contains('theater-mode')) stage.classList.remove('theater-mode');
    fullscreen.textContent = stage.classList.contains('theater-mode') || document.fullscreenElement === stage
      ? 'Salir de vista ampliada' : (typeof stage.requestFullscreen === 'function' ? 'Pantalla completa' : 'Ampliar vista');
  }
  function attachScreen(track, participant, local = false) {
    const id = participant.identity;
    const existing = screenTiles.get(id);
    if (existing?.track === track) return;
    if (!existing && screenTiles.size >= 2) {
      setStatus('Ya se muestran dos pantallas. El límite se controla al iniciar el compartido desde Domus Salud.');
      return;
    }
    if (existing) { existing.track.detach().forEach((el) => el.remove()); existing.node.remove(); screenTiles.delete(id); }
    const node = document.createElement('section'); node.className = 'video-screen-tile';
    const label = document.createElement('strong');
    label.textContent = `Pantalla de ${participant.name || (local ? 'ti' : 'participante')}`;
    const video = track.attach(); video.autoplay = true; video.playsInline = true;
    if (local) video.muted = true;
    node.append(video, label); stageGrid.append(node);
    screenTiles.set(id, { node, track }); refreshStage();
  }
  function removeScreen(participant, track) {
    if (!participant) return;
    const entry = screenTiles.get(participant.identity);
    if (!entry || (track && entry.track !== track)) return;
    entry.track.detach().forEach((el) => el.remove()); entry.node.remove();
    screenTiles.delete(participant.identity); refreshStage();
  }
  function attach(track, publication, participant) {
    if (!participant || participant.isAgent) return;
    if (isScreen(publication)) { attachScreen(track, participant); return; }
    const id = participant.identity;
    if (track.kind === 'audio') {
      // TrackSubscribed y el inventario inicial pueden referirse a la MISMA pista.
      if (remoteAudios.get(track.sid || track) === track) return;
      const element = track.attach(); element.autoplay = true;
      remoteAudios.set(track.sid || track, track); audioHost.append(element);
      return;
    }
    // Solo cámara: cada identidad tiene como máximo un <video>.
    if (!isCamera(publication)) return;
    const existing = remoteCameras.get(id);
    if (existing?.track === track) return;
    if (existing) existing.track.detach().forEach((element) => element.remove());
    const element = track.attach(); element.autoplay = true; element.playsInline = true;
    const host = tile(id, participant.name).querySelector('.video-call-media');
    host.replaceChildren(element);
    remoteCameras.set(id, {track, element});
  }
  function detach(track, publication, participant) {
    if (isScreen(publication)) { removeScreen(participant, track); return; }
    if (track.kind === 'audio') remoteAudios.delete(track.sid || track);
    else if (participant && remoteCameras.get(participant.identity)?.track === track)
      remoteCameras.delete(participant.identity);
    track.detach().forEach((element) => element.remove());
  }
  function localVideoTrack() {
    if (!room) return null;
    for (const pub of room.localParticipant.videoTrackPublications.values()) {
      if (pub.track && isCamera(pub)) return pub.track;
    }
    return null;
  }
  function renderLocal() {
    if (!room) return;
    const local = room.localParticipant;
    const node = tile(local.identity, `${local.name || 'Yo'} (tú)`);
    const host = node.querySelector('.video-call-media');
    // No volver a llamar attach() para cada render; conservamos un solo elemento local.
    const publication = [...local.videoTrackPublications.values()].find((pub) => pub.track && isCamera(pub));
    if (!publication) {
      host.replaceChildren();
    } else if (host.dataset.trackSid !== publication.track.sid || !host.firstElementChild) {
      for (const old of local.videoTrackPublications.values()) {
        if (old.track && isCamera(old)) old.track.detach().forEach((element) => element.remove());
      }
      const video = publication.track.attach(); video.muted = true; video.playsInline = true;
      host.replaceChildren(video); host.dataset.trackSid = publication.track.sid || 'local-camera';
    }
    mic.textContent = local.isMicrophoneEnabled ? 'Silenciar micrófono' : 'Activar micrófono';
    camera.textContent = local.isCameraEnabled ? 'Apagar cámara' : 'Activar cámara';
    const cameraReady = local.isCameraEnabled && !!localVideoTrack();
    blurButton.disabled = !cameraReady;
    backgroundsButton.disabled = !cameraReady;
    blurButton.textContent = blurActive ? 'Quitar desenfoque' : 'Difuminar fondo';
    backgroundsButton.textContent = backgroundMode === 'image' ? 'Fondo activo' : 'Fondos';
    backgroundOptions.forEach((option) => {
      const selected = option.dataset.videoBackgroundOption === backgroundMode
        && (backgroundMode !== 'image' || option.dataset.videoBackgroundSrc === backgroundSrc);
      option.setAttribute('aria-pressed', String(selected));
    });
  }
  function renderLocalScreens() {
    if (!room) return;
    const local = room.localParticipant;
    const publication = [...local.videoTrackPublications.values()].find((p) => p.track && isScreen(p));
    if (publication) attachScreen(publication.track, local, true);
    else removeScreen(local);
    screen.textContent = publication ? 'Dejar de compartir' : 'Compartir pantalla';
  }
  async function releaseShare() {
    if (shareTimer) { clearInterval(shareTimer); shareTimer = null; }
    const lease = shareLease; shareLease = null;
    if (lease && context) {
      try { await context.db.rpc('video_screen_release', { p_meeting_id: context.meeting.id, p_lease_id: lease }); }
      catch (_) { /* El cupo caduca en Supabase en 35 s. */ }
    }
  }
  async function stopShare() {
    if (stoppingShare) return;
    stoppingShare = true;
    try {
      if (room?.localParticipant.isScreenShareEnabled) {
        await room.localParticipant.setScreenShareEnabled(false);
      }
    } catch (error) { setStatus(`No se pudo detener la pantalla: ${error.message}`); }
    finally {
      await releaseShare(); renderLocalScreens(); stoppingShare = false;
    }
  }
  function monitorShare(nextRoom) {
    if (shareTimer) clearInterval(shareTimer);
    let missed = 0;
    shareTimer = setInterval(async () => {
      if (room !== nextRoom || !shareLease) return;
      if (!nextRoom.localParticipant.isScreenShareEnabled) { await releaseShare(); renderLocalScreens(); return; }
      const lease = shareLease;
      try {
        const { data, error } = await context.db.rpc('video_screen_touch', {
          p_meeting_id: context.meeting.id, p_lease_id: lease
        });
        if (error || data !== true) {
          setStatus('Se perdió la reserva del cupo. Se detendrá la pantalla para respetar el límite.');
          await stopShare();
        } else missed = 0;
      } catch (_) {
        missed++;
        if (missed >= 2) {
          setStatus('Sin conexión con el control de cupos. Se detendrá la pantalla para evitar superar el límite.');
          await stopShare();
        }
      }
    }, 10000);
  }
  function resetBackgroundState() {
    blurActive = false; blurTrack = null;
    backgroundProcessor = null; backgroundTrack = null;
    backgroundMode = 'none'; backgroundSrc = '';
  }
  async function loadBackgroundModule() {
    if (!processorModule) {
      // El procesamiento ocurre en el navegador; LiveKit recibe la pista ya compuesta.
      processorModule = await import('https://cdn.jsdelivr.net/npm/@livekit/track-processors@0.8.1/+esm');
    }
    if (!processorModule.supportsBackgroundProcessors?.()) {
      throw new Error('Este navegador no permite procesar fondos virtuales. Prueba Chrome o Edge actualizado.');
    }
    return processorModule;
  }
  async function applyBackground(mode, imagePath = '') {
    const track = localVideoTrack();
    if (!track) throw new Error('Primero activa la cámara.');
    if (mode === 'none') {
      if (backgroundTrack === track || blurTrack === track) {
        await track.stopProcessor();
      }
      resetBackgroundState();
      renderLocal();
      setStatus('Fondo desactivado. Tu cámara vuelve a mostrar la imagen original.');
      return;
    }
    await loadBackgroundModule();
    const options = mode === 'blur'
      ? { mode: 'background-blur', blurRadius: 12 }
      : { mode: 'virtual-background', imagePath };
    if (backgroundProcessor && backgroundTrack === track && typeof backgroundProcessor.switchTo === 'function') {
      await backgroundProcessor.switchTo(options);
    } else {
      if (backgroundTrack === track || blurTrack === track) {
        try { await track.stopProcessor(); } catch (_) {}
      }
      const processor = mode === 'blur'
        ? processorModule.BackgroundProcessor({ mode: 'background-blur', blurRadius: 12 })
        : processorModule.BackgroundProcessor({ mode: 'virtual-background', imagePath });
      await track.setProcessor(processor);
      backgroundProcessor = processor;
      backgroundTrack = track;
    }
    backgroundMode = mode; backgroundSrc = mode === 'image' ? imagePath : '';
    blurActive = mode === 'blur'; blurTrack = track;
    renderLocal();
    setStatus(mode === 'blur'
      ? 'Desenfoque activado antes de enviar tu cámara.'
      : 'Fondo virtual aplicado antes de enviar tu cámara.');
  }
  async function changeBlur() {
    await applyBackground(blurActive ? 'none' : 'blur');
  }
  function availableDevices(kind) {
    return window.LivekitClient.Room.getLocalDevices(kind);
  }
  async function fillDevices(kind, element) {
    const previous = element.value;
    const devices = await availableDevices(kind);
    element.replaceChildren();
    const fallback = document.createElement('option'); fallback.value = ''; fallback.textContent = 'Predeterminado del sistema';
    element.append(fallback);
    devices.forEach((device, index) => {
      const option = document.createElement('option'); option.value = device.deviceId;
      option.textContent = device.label || `${kind === 'audioinput' ? 'Micrófono' : 'Altavoz'} ${index + 1}`;
      element.append(option);
    });
    if ([...element.options].some((o) => o.value === previous)) element.value = previous;
    else if (room?.getActiveDevice?.(kind)) element.value = room.getActiveDevice(kind);
  }
  async function refreshDevices() {
    if (!room) return;
    try {
      await fillDevices('audioinput', input);
      const supported = typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
      output.disabled = !supported;
      if (supported) await fillDevices('audiooutput', output);
      else { output.replaceChildren(new Option('No disponible en este navegador', '')); }
      deviceMessage.textContent = supported ? 'Puedes cambiar los dispositivos durante la llamada.' : 'El navegador no permite elegir la salida de audio.';
    } catch (error) { deviceMessage.textContent = `Dispositivos: ${error.message}`; }
  }
  async function leave() {
    window.DomusVideoChat?.stop();
    window.DomusTranscription?.stop();
    window.DomusInterviews?.stopCall();
    window.DomusLiveMinutes?.stop();
    const previous = room; room = null;
    if (previous) {
      try { await previous.disconnect(); } catch (_) {}
    }
    await releaseShare(); context = null;
    resetBackgroundState();
    overlay.hidden = true; grid.replaceChildren(); stageGrid.replaceChildren(); audioHost.replaceChildren();
    tiles.clear(); screenTiles.clear(); remoteCameras.clear(); remoteAudios.clear();
    stage.classList.remove('theater-mode'); refreshStage();
    devicesPanel.hidden = true; backgroundsPanel.hidden = true;
    backgroundsButton.setAttribute('aria-expanded', 'false'); setStatus('Desconectado');
  }
  let livekitLoading;
  function loadLivekit82() {
    if (window.LivekitClient?.Room) return Promise.resolve();
    if (!livekitLoading) livekitLoading = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/livekit-client@2/dist/livekit-client.umd.min.js';
      script.onload = () => window.LivekitClient?.Room ? resolve() : reject(new Error('LiveKit no disponible'));
      script.onerror = () => { script.remove(); reject(new Error('No se pudo cargar LiveKit. Intenta nuevamente.')); };
      document.head.appendChild(script);
    }).catch(error => { livekitLoading = null; throw error; });
    return livekitLoading;
  }
  async function join(meeting, db, member) {
    if (joining || room) throw new Error('Ya existe una videollamada abierta.');
    joining = true; overlay.hidden = false;
    $('[data-video-call-title]').textContent = meeting.title;
    setStatus('Validando acceso y preparando sala...');
    try {
      await loadLivekit82();
      const { data: { session }, error } = await db.auth.getSession();
      if (error || !session?.access_token) throw new Error('Tu sesión de Supabase venció. Vuelve a ingresar.');
      const response = await fetch('/api/video-token', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ meetingId: meeting.id }), cache: 'no-store'
      });
      const credentials = await response.json().catch(() => ({}));
      if (!response.ok || !credentials.token || !credentials.url) throw new Error(credentials.error || 'No fue posible obtener acceso a LiveKit.');
      const client = window.LivekitClient;
      const nextRoom = new client.Room({ adaptiveStream: true, dynacast: true });
      room = nextRoom; context = { meeting, db, member };
      nextRoom.on(client.RoomEvent.TrackSubscribed, attach);
      nextRoom.on(client.RoomEvent.TrackUnsubscribed, detach);
      nextRoom.on(client.RoomEvent.ParticipantDisconnected, (participant) => {
        removeScreen(participant);
        tiles.get(participant.identity)?.remove(); tiles.delete(participant.identity);
        remoteCameras.delete(participant.identity);
      });
      nextRoom.on(client.RoomEvent.LocalTrackPublished, () => { renderLocal(); renderLocalScreens(); });
      nextRoom.on(client.RoomEvent.LocalTrackUnpublished, (publication) => {
        renderLocal(); renderLocalScreens();
        if (isScreen(publication) && shareLease && !stoppingShare) void releaseShare();
        if (isCamera(publication)) { resetBackgroundState(); renderLocal(); }
      });
      nextRoom.on(client.RoomEvent.Disconnected, () => { if (room === nextRoom) void leave(); });
      nextRoom.on(client.RoomEvent.MediaDevicesChanged, () => { if (!devicesPanel.hidden) void refreshDevices(); });
      setStatus('Conectando con LiveKit...');
      await nextRoom.connect(credentials.url, credentials.token);
      tile(nextRoom.localParticipant.identity, `${nextRoom.localParticipant.name || 'Yo'} (tú)`);
      for (const participant of nextRoom.remoteParticipants.values()) {
        if (participant.isAgent) continue;
        tile(participant.identity, participant.name);
        for (const publication of participant.trackPublications.values()) {
          if (publication.track && publication.isSubscribed) attach(publication.track, publication, participant);
        }
      }
      renderLocalScreens();
      setStatus('Conectado. Activa cámara y micrófono cuando quieras.');
      // Chat y transcripción existentes conservan el mismo objeto Room.
      if (window.DomusVideoChat) {
        try {
          void window.DomusVideoChat.start(nextRoom, meeting, db, member)
            .catch((err) => setStatus(`Videollamada conectada. Chat: ${err.message || 'temporalmente no disponible'}.`));
        } catch (err) { setStatus(`Videollamada conectada. Chat: ${err.message || 'temporalmente no disponible'}.`); }
      }
      if (window.DomusTranscription) {
        void window.DomusTranscription.start(nextRoom, meeting, db, member)
          .catch((err) => setStatus(`Videollamada conectada. Transcripción: ${err.message || 'no disponible'}.`));
      }
      if (meeting.meeting_type === 'interview') window.DomusInterviews?.startCall(meeting);
      else window.DomusLiveMinutes?.start(meeting, db, member);
      try { await nextRoom.localParticipant.enableCameraAndMicrophone(); }
      catch (_) { setStatus('Conectado. Permite cámara/micrófono en el navegador o usa los botones.'); }
      renderLocal();
    } catch (error) { await leave(); throw error; }
    finally { joining = false; }
  }
  overlay.querySelectorAll('[data-video-leave]').forEach((button) => button.addEventListener('click', () => void leave()));
  mic.addEventListener('click', async () => {
    if (!room) return;
    mic.disabled = true;
    try { await room.localParticipant.setMicrophoneEnabled(!room.localParticipant.isMicrophoneEnabled); renderLocal(); }
    catch (error) { setStatus(`Micrófono: ${error.message}`); }
    finally { mic.disabled = false; }
  });
  camera.addEventListener('click', async () => {
    if (!room) return;
    camera.disabled = true;
    try {
      const enabled = !room.localParticipant.isCameraEnabled;
      await room.localParticipant.setCameraEnabled(enabled);
      if (!enabled) { resetBackgroundState(); backgroundsPanel.hidden = true; backgroundsButton.setAttribute('aria-expanded', 'false'); }
      renderLocal();
    } catch (error) { setStatus(`Cámara: ${error.message}`); }
    finally { camera.disabled = false; }
  });
  blurButton.addEventListener('click', async () => {
    if (!room) return;
    blurButton.disabled = true; setStatus('Procesando desenfoque de la cámara...');
    try { await changeBlur(); }
    catch (error) { setStatus(`Fondo: ${error.message}`); }
    finally { renderLocal(); }
  });
  backgroundsButton.addEventListener('click', () => {
    if (!room || backgroundsButton.disabled) return;
    backgroundsPanel.hidden = !backgroundsPanel.hidden;
    backgroundsButton.setAttribute('aria-expanded', String(!backgroundsPanel.hidden));
    if (!backgroundsPanel.hidden) {
      devicesPanel.hidden = true; devicesButton.setAttribute('aria-expanded', 'false');
    }
  });
  backgroundsClose.addEventListener('click', () => {
    backgroundsPanel.hidden = true; backgroundsButton.setAttribute('aria-expanded', 'false');
  });
  backgroundOptions.forEach((option) => option.addEventListener('click', async () => {
    if (!room) return;
    const mode = option.dataset.videoBackgroundOption;
    const imagePath = option.dataset.videoBackgroundSrc || '';
    backgroundOptions.forEach((item) => { item.disabled = true; });
    setStatus(mode === 'image' ? 'Aplicando fondo virtual...' : mode === 'blur' ? 'Aplicando desenfoque...' : 'Quitando fondo...');
    try {
      await applyBackground(mode, imagePath);
      backgroundsPanel.hidden = true; backgroundsButton.setAttribute('aria-expanded', 'false');
    } catch (error) { setStatus(`Fondo: ${error.message}`); }
    finally { backgroundOptions.forEach((item) => { item.disabled = false; }); renderLocal(); }
  }));
  devicesButton.addEventListener('click', async () => {
    if (!room) return;
    devicesPanel.hidden = !devicesPanel.hidden;
    devicesButton.setAttribute('aria-expanded', String(!devicesPanel.hidden));
    if (!devicesPanel.hidden) { backgroundsPanel.hidden = true; backgroundsButton.setAttribute('aria-expanded', 'false'); }
    if (!devicesPanel.hidden) await refreshDevices();
  });
  for (const [kind, select] of [['audioinput', input], ['audiooutput', output]]) {
    select.addEventListener('change', async () => {
      if (!room) return;
      select.disabled = true;
      try {
        await room.switchActiveDevice(kind, select.value || 'default');
        deviceMessage.textContent = kind === 'audioinput' ? 'Micrófono seleccionado.' : 'Salida de audio seleccionada.';
      } catch (error) { deviceMessage.textContent = `No se pudo cambiar el dispositivo: ${error.message}`; }
      finally { select.disabled = kind === 'audiooutput' && !(typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype); }
    });
  }
  screen.addEventListener('click', async () => {
    if (!room || !context) return;
    screen.disabled = true;
    try {
      if (room.localParticipant.isScreenShareEnabled) { await stopShare(); return; }
      // Cupo atómico en Supabase ANTES de solicitar permiso de pantalla.
      const { data, error } = await context.db.rpc('video_screen_claim', { p_meeting_id: context.meeting.id });
      if (error || !data) throw new Error(error?.message || 'No se pudo reservar un cupo de pantalla.');
      shareLease = data;
      try { await room.localParticipant.setScreenShareEnabled(true); }
      catch (err) { await releaseShare(); throw err; }
      renderLocalScreens(); monitorShare(room);
      setStatus('Compartiendo pantalla. Cupo reservado en Supabase.');
    } catch (error) { setStatus(`Pantalla: ${error.message}`); }
    finally { renderLocalScreens(); screen.disabled = false; }
  });
  fullscreen.addEventListener('click', async () => {
    if (!screenTiles.size) return;
    if (stage.classList.contains('theater-mode')) { stage.classList.remove('theater-mode'); refreshStage(); return; }
    if (typeof stage.requestFullscreen !== 'function') {
      stage.classList.add('theater-mode'); refreshStage();
      setStatus('Vista ampliada dentro del navegador (iPhone y WhatsApp no siempre permiten pantalla completa nativa).');
      return;
    }
    try {
      if (document.fullscreenElement === stage && document.exitFullscreen) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch (_) {
      stage.classList.add('theater-mode');
      setStatus('Pantalla completa no disponible: vista ampliada activada.');
    }
    refreshStage();
  });
  document.addEventListener('fullscreenchange', refreshStage);
  refreshStage();
  window.DomusVideoCall = { join, leave };
})();
