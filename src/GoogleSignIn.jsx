import React, { useEffect, useRef, useState } from 'react';
import { authenticateGoogle } from './localAuth';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export function GoogleSignIn({ onLogin }) {
  const button = useRef(null);
  const buttonFrame = useRef(null);
  const callback = useRef(onLogin);
  const [error, setError] = useState('');
  callback.current = onLogin;

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    let script = document.querySelector('script[data-google-identity]');
    function render() {
      if (!active || !button.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          if (!active) return;
          try {
            if (!credential) throw new Error('Google did not return a credential.');
            setError('');
            const session = await authenticateGoogle(credential);
            if (active) callback.current(session);
          } catch (err) {
            if (active) setError(err.message || 'Google sign-in failed.');
          }
        },
      });
      button.current.replaceChildren();
      const width = buttonFrame.current?.clientWidth || 400;
      const buttonWidth = Math.min(width, 400);
      button.current.style.width = `${buttonWidth}px`;
      button.current.style.transform = `scale(${width / buttonWidth}, 1.25)`;
      window.google.accounts.id.renderButton(button.current, { theme: 'outline', size: 'large', text: 'continue_with', width: buttonWidth, locale: 'en' });
    }
    function failed() { if (active) setError('Could not load Google Sign-In. Check your connection.'); }
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.dataset.googleIdentity = 'true';
      document.head.appendChild(script);
    }
    script.addEventListener('load', render);
    script.addEventListener('error', failed);
    render();
    const observer = new ResizeObserver(render);
    if (buttonFrame.current) observer.observe(buttonFrame.current);
    return () => { active = false; observer.disconnect(); script.removeEventListener('load', render); script.removeEventListener('error', failed); };
  }, []);

  return <div className="google-sign-in">
    <div className="sign-in-divider">or</div>
    {clientId ? <div className="google-button-frame" ref={buttonFrame}><div className="google-button-render" ref={button} /></div> : <p className="test-note">Google sign-in is not configured.</p>}
    {error && <p className="auth-error" role="alert">{error}</p>}
  </div>;
}
