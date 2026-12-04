import { useState } from 'react';
import { imageUrl } from '../api/client';

// Profile picture with an initials placeholder when there is none (or it fails to load).
export default function Avatar({ src, name = '', size = 40, preview = false }) {
  const [failed, setFailed] = useState(false);
  const url = preview ? src : imageUrl(src);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';

  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };

  if (!url || failed) {
    return (
      <span className="avatar avatar-placeholder" style={style} role="img" aria-label={`No photo for ${name || 'employee'}`}>
        {initials}
      </span>
    );
  }
  return (
    <img
      className="avatar"
      style={style}
      src={url}
      alt={`Photo of ${name || 'employee'}`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
