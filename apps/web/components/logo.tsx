export function Logo() {
  return (
    <div className="brand-mark" aria-label="TerraTick logo">
      <svg viewBox="0 0 64 64" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="leafGradient" x1="12" y1="10" x2="52" y2="54">
            <stop stopColor="#7E8F55" />
            <stop offset="1" stopColor="#C77843" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="27" fill="#F4E7D2" stroke="#463F32" strokeWidth="3" />
        <path
          d="M31 17c10 1 17 8 17 18 0 8-6 14-14 14-9 0-16-7-16-16 0-8 5-14 13-16Z"
          fill="url(#leafGradient)"
        />
        <path
          d="M25 38c6-4 11-8 16-15"
          fill="none"
          stroke="#463F32"
          strokeLinecap="round"
          strokeWidth="3"
        />
        <path
          d="M32 12v8M32 44v8M52 32h-7M19 32h-7"
          stroke="#463F32"
          strokeLinecap="round"
          strokeWidth="3"
        />
      </svg>
    </div>
  );
}
