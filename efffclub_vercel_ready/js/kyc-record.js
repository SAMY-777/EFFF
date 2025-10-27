
// KYC 5s Recorder Helper
(function(){
  // Patch DB.signup so if caller didn't include videoUrl, we inject ours
  const tryPatch = ()=>{
    if(window.DB && typeof window.DB.signup === 'function' && !window.DB.__patched){
      const orig = window.DB.signup.bind(window.DB);
      window.DB.signup = function(role, payload){
        payload = payload || {};
        if(!payload.videoUrl && window.__kycDataUrl){
          payload.videoUrl = window.__kycDataUrl;
        }
        return orig(role, payload);
      };
      window.DB.__patched = true;
    }
  };
  tryPatch();
  const mo = new MutationObserver(()=>{
    tryPatch();
    // Look for a file input inside the auth/signup area
    const fileInputs = document.querySelectorAll('#app input[type="file"]');
    fileInputs.forEach((inp)=>{
      if(inp.__recBound) return;
      inp.__recBound = true;

      // container
      const wrap = document.createElement('div');
      wrap.style.display = 'flex';
      wrap.style.gap = '12px';
      wrap.style.alignItems = 'center';
      wrap.style.marginTop = '8px';

      const btn = document.createElement('button');
      btn.className = 'btn';
      btn.type = 'button';
      btn.textContent = 'Record 5s KYC';
      btn.title = 'Record a 5-second camera clip';

      const status = document.createElement('span');
      status.style.fontSize = '12px';
      status.style.opacity = '0.8';
      status.textContent = '';

      const preview = document.createElement('video');
      preview.style.display = 'none';
      preview.controls = true;
      preview.style.width = '100%';
      preview.style.background = '#000';
      preview.style.marginTop = '8px';

      wrap.appendChild(btn);
      wrap.appendChild(status);
      inp.insertAdjacentElement('afterend', wrap);
      inp.parentElement.insertAdjacentElement('beforeend', preview);

      let mediaStream = null;

      btn.onclick = async ()=>{
        status.textContent = 'Starting camera...';
        try{
          mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        }catch(err){
          status.textContent = 'Camera permission denied';
          console.error(err);
          return;
        }
        status.textContent = 'Recording (5s)...';
        const preferred = (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('video/mp4;codecs=avc1,mp4a')) 
        ? 'video/mp4;codecs=avc1,mp4a' 
        : 'video/webm;codecs=vp8,opus';
      const rec = new MediaRecorder(mediaStream, { mimeType: preferred });
        const chunks = [];
        rec.ondataavailable = e=>{ if(e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = async ()=>{
          const mime = rec.mimeType || preferred || 'video/webm';
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          preview.src = url;
          preview.style.display = 'block';
          // Convert to dataURL so we can persist in localStorage
          const fr = new FileReader();
          fr.onload = ()=>{
            const dataUrl = fr.result;
            window.__kycDataUrl = dataUrl; window.__kycMime = blob.type;     // used by patched DB.signup
            status.textContent = 'Recorded ✓';
          };
          fr.readAsDataURL(blob);
          mediaStream.getTracks().forEach(t=> t.stop());
        };
        rec.start();
        setTimeout(()=> rec.stop(), 5000);
      };
    });
  });
  mo.observe(document.getElementById('app'), { childList:true, subtree:true });
})();
