import React, { useId } from 'react';

interface LogoProps {
  className?: string;
  isAnimating?: boolean;
  skin?: string;
}

const Logo: React.FC<LogoProps> = ({ className, isAnimating = false, skin }) => {
  const uniqueId = useId().replace(/:/g, '');
  const gradientId = `buddy-gradient-${uniqueId}`;
  
  const isScholar = skin === 'mascot_scholar';
  const isMaster = skin === 'mascot_master';
  const isLegend = skin === 'mascot_legend';

  // Skin colors
  const isGolden = skin === 'mascot_golden';
  const isWizard = skin === 'mascot_wizard';
  const isSteampunk = skin === 'mascot_steampunk';
  const isAstronaut = skin === 'mascot_astronaut';
  const isBotanist = skin === 'mascot_botanist';
  const isPixel = skin === 'mascot_pixel';
  const isNinja = skin === 'mascot_ninja';
  const isScientist = skin === 'mascot_scientist';
  const isDragon = skin === 'mascot_dragon';
  const isCat = skin === 'mascot_cat';
  const isDog = skin === 'mascot_dog';
  const isPanda = skin === 'mascot_panda';
  const isUnicorn = skin === 'mascot_unicorn';
  const isGhost = skin === 'mascot_ghost';
  const isVampire = skin === 'mascot_vampire';
  const isKnight = skin === 'mascot_knight';
  const isKing = skin === 'mascot_king';

  return (
    <>
      <svg
        className={className}
        viewBox="0 0 128 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="XeloStudy Mascot"
      >
        <defs>
          <radialGradient id={gradientId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(76 45) rotate(90) scale(60)">
            <stop stopColor={
                isGolden ? "#FFD700" : 
                isWizard ? "#A78BFF" : 
                isSteampunk ? "#D97706" : 
                isAstronaut ? "#CBD5E1" :
                isBotanist ? "#34D399" :
                isPixel ? "#6366F1" :
                isNinja ? "#1F2937" :
                isScientist ? "#E2E8F0" :
                isDragon ? "#EF4444" :
                isCat ? "#F9A8D4" :
                isDog ? "#FCD34D" :
                isPanda ? "#FFFFFF" :
                isUnicorn ? "#F472B6" :
                isGhost ? "#F1F5F9" :
                isVampire ? "#4C1D95" :
                isKnight ? "#94A3B8" :
                isKing ? "#F59E0B" :
                isLegend ? "#FFFB00" : 
                isMaster ? "#A78BFF" : "#A7C5FF"
            } />
            <stop offset="1" stopColor={
                isGolden ? "#B45309" : 
                isWizard ? "#4F46E5" : 
                isSteampunk ? "#78350F" : 
                isAstronaut ? "#475569" :
                isBotanist ? "#064E3B" :
                isPixel ? "#312E81" :
                isNinja ? "#000000" :
                isScientist ? "#475569" :
                isDragon ? "#7F1D1D" :
                isCat ? "#BE185D" :
                isDog ? "#92400E" :
                isPanda ? "#000000" :
                isUnicorn ? "#9D174D" :
                isGhost ? "#94A3B8" :
                isVampire ? "#1E1B4B" :
                isKnight ? "#334155" :
                isKing ? "#78350F" :
                isLegend ? "#FF6B00" : 
                isMaster ? "#6366F1" : "#6284FF"
            } />
          </radialGradient>
          <filter id={`glow-${uniqueId}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={isLegend || isGolden || isWizard || isAstronaut ? "10" : "5"} result="blur" />
          </filter>
        </defs>

        {(isAnimating || isGolden || isWizard || isAstronaut || isUnicorn || isKing) && (
          <g className="sparkle-orbit">
            <circle cx="106" cy="56" r={isLegend || isGolden || isKing ? "5" : "3"} fill={isGolden || isKing ? "#FCD34D" : isWizard ? "#C084FC" : isAstronaut ? "#FFF" : isUnicorn ? "#F472B6" : "#A7C5FF"} className="sparkle shadow-glow" />
            <circle cx="22" cy="76" r={isLegend || isKing ? "4" : "2"} fill={isGolden || isKing ? "#FBBF24" : "#FFF"} className="sparkle" style={{ animationDelay: '-5s' }} />
          </g>
        )}
        
        {(isLegend || isGolden || isKing) && (
           <circle cx="64" cy="64" r="62" fill="none" stroke={isGolden || isKing ? "#F59E0B" : "#FFD700"} strokeWidth="2" strokeDasharray="10 5" className="animate-spin-slow" />
        )}

        <g className={isAnimating ? 'buddy-body' : ''}>
          {/* Aura */}
          {!isPixel && <circle cx="64" cy="64" r="42" fill={`url(#${gradientId})`} opacity={isLegend || isGolden || isWizard || isAstronaut ? "0.9" : "0.5"} filter={`url(#glow-${uniqueId})`} />}
          
          {/* Main body */}
          {isPixel ? (
              <g transform="translate(22, 22)">
                  <rect width="84" height="84" fill={`url(#${gradientId})`} />
                  <rect x="12" y="30" width="12" height="12" fill="white" />
                  <rect x="60" y="30" width="12" height="12" fill="white" />
                  <rect x="24" y="60" width="36" height="6" fill="white" />
              </g>
          ) : (
              <circle cx="64" cy="64" r="42" fill={`url(#${gradientId})`} opacity={isGhost ? "0.6" : "1"} />
          )}
          
          {/* Ninja Mask */}
          {isNinja && (
              <g transform="translate(22, 45)">
                  <rect width="84" height="25" fill="#111827" />
                  <rect x="20" y="5" width="44" height="15" rx="5" fill="#374151" />
              </g>
          )}

          {/* Scientist Glasses */}
          {isScientist && (
              <g transform="translate(34, 50)">
                  <circle cx="12" cy="8" r="10" fill="white" opacity="0.2" stroke="white" strokeWidth="2" />
                  <circle cx="48" cy="8" r="10" fill="white" opacity="0.2" stroke="white" strokeWidth="2" />
                  <path d="M22 8H38" stroke="white" strokeWidth="2" />
              </g>
          )}

          {/* Dragon Horns */}
          {isDragon && (
              <g transform="translate(34, 10)">
                  <path d="M0 20L10 0L20 20" fill="#EF4444" />
                  <path d="M40 20L50 0L60 20" fill="#EF4444" />
              </g>
          )}

          {/* Cat Ears */}
          {isCat && (
              <g transform="translate(34, 15)">
                  <path d="M0 20L15 0L30 20" fill="#F9A8D4" />
                  <path d="M30 20L45 0L60 20" fill="#F9A8D4" />
              </g>
          )}

          {/* Dog Ears */}
          {isDog && (
              <g transform="translate(34, 25)">
                  <rect width="15" height="30" rx="7" fill="#92400E" />
                  <rect x="45" width="15" height="30" rx="7" fill="#92400E" />
              </g>
          )}

          {/* Panda Ears */}
          {isPanda && (
              <g transform="translate(34, 20)">
                  <circle cx="5" cy="5" r="10" fill="black" />
                  <circle cx="55" cy="5" r="10" fill="black" />
              </g>
          )}

          {/* Unicorn Horn */}
          {isUnicorn && (
              <g transform="translate(54, 5)">
                  <path d="M10 0L20 40L0 40Z" fill="#F472B6" />
                  <path d="M0 40C0 40 10 45 20 40" stroke="#FFF" strokeWidth="2" />
              </g>
          )}

          {/* Vampire Cape/Collar */}
          {isVampire && (
              <g transform="translate(22, 64)">
                  <path d="M0 0L20 -20L64 0L108 -20L128 0" stroke="#EF4444" strokeWidth="4" />
              </g>
          )}

          {/* Knight Helmet */}
          {isKnight && (
              <g transform="translate(22, 22)">
                  <path d="M0 42A42 42 0 0 1 84 42L84 84L0 84Z" fill="#475569" />
                  <rect x="10" y="40" width="64" height="10" fill="#1E293B" />
              </g>
          )}

          {/* King Crown */}
          {isKing && (
              <g transform="translate(34, 5) scale(0.6)">
                  <path d="M0 40L20 0L50 30L80 0L100 40Z" fill="#F59E0B" />
                  <circle cx="20" cy="0" r="5" fill="#EF4444" />
                  <circle cx="50" cy="30" r="5" fill="#3B82F6" />
                  <circle cx="80" cy="0" r="5" fill="#EF4444" />
              </g>
          )}
          
          {/* Scientist Glasses */}
          {isScientist && (
              <g transform="translate(38, 50) scale(0.9)">
                  <circle cx="11" cy="7" r="10" fill="white" opacity="0.2" stroke="white" strokeWidth="2" />
                  <circle cx="41" cy="7" r="10" fill="white" opacity="0.2" stroke="white" strokeWidth="2" />
                  <path d="M21 7H31" stroke="white" strokeWidth="2" />
              </g>
          )}

          {/* Ninja Mask */}
          {isNinja && (
              <g transform="translate(22, 45)">
                  <rect width="84" height="25" rx="5" fill="#111827" />
                  <rect x="10" y="5" width="64" height="15" rx="2" fill="#374151" opacity="0.5" />
              </g>
          )}

          {/* Dragon Wings */}
          {isDragon && (
              <g transform="translate(10, 40)">
                  <path d="M0 20C0 20 20 0 40 20L40 60C40 60 20 40 0 60Z" fill="#7F1D1D" />
                  <path d="M108 20C108 20 88 0 68 20L68 60C68 60 88 40 108 60Z" fill="#7F1D1D" />
              </g>
          )}
          {isScholar && !isAstronaut && !isPixel && (
            <g transform="translate(34, 15) scale(0.6)">
                <path d="M50 0L100 25L50 50L0 25L50 0Z" fill="#1E293B" />
                <path d="M20 30V45C20 45 35 55 50 55C65 55 80 45 80 45V30" fill="#1E293B" />
                <path d="M100 25V60" stroke={isLegend || isGolden ? "#FFD700" : "#94A3B8"} strokeWidth="2" />
                <circle cx="100" cy="60" r="4" fill={isLegend || isGolden ? "#FFD700" : "#94A3B8"} />
            </g>
          )}

          {/* Steampunk Goggles */}
          {isSteampunk && (
            <g transform="translate(38, 50) scale(0.9)">
                 <circle cx="11" cy="7" r="8" fill="#78350F" stroke="#F59E0B" strokeWidth="2" />
                 <circle cx="41" cy="7" r="8" fill="#78350F" stroke="#F59E0B" strokeWidth="2" />
                 <path d="M19 7H33" stroke="#F59E0B" strokeWidth="3" />
            </g>
          )}

          {/* Astronaut Visor */}
          {isAstronaut && (
            <g transform="translate(34, 40)">
                <rect width="60" height="34" rx="17" fill="#0F172A" />
                <rect x="5" y="5" width="50" height="12" rx="6" fill="white" opacity="0.1" />
            </g>
          )}

          {/* Botanist Leaf */}
          {isBotanist && (
              <g transform="translate(50, 10) scale(0.8)">
                  <path d="M10 30C10 30 30 10 50 10C50 10 50 30 30 50C30 50 10 50 10 30Z" fill="#10B981" />
                  <path d="M10 30L50 10" stroke="#064E3B" strokeWidth="2" />
              </g>
          )}

          {/* Wizard Hat */}
          {isWizard && (
            <g transform="translate(44, 5) scale(0.5)">
                <path d="M40 0L80 70L0 70L40 0Z" fill="#4338CA" />
                <path d="M0 70C0 70 40 85 80 70" stroke="#FCD34D" strokeWidth="4" />
                <circle cx="40" cy="20" r="3" fill="#FFF" className="animate-pulse" />
            </g>
          )}

          {/* Cool Shades for Master */}
          {isMaster && !isSteampunk && !isAstronaut && !isPixel && (
             <g transform="translate(38, 50) scale(0.9)">
                 <rect x="0" y="0" width="22" height="14" rx="4" fill="#0f172a" />
                 <rect x="30" y="0" width="22" height="14" rx="4" fill="#0f172a" />
                 <path d="M22 7H30" stroke="#0f172a" strokeWidth="4" />
                 {isLegend && <rect x="2" y="2" width="6" height="2" fill="white" opacity="0.3" />}
             </g>
          )}

          {/* Default Eyes */}
          {!isMaster && !isSteampunk && !isAstronaut && !isPixel && (
            <g>
              <circle cx="54" cy="60" r="7" fill="white" className={isAnimating ? 'buddy-eye-left' : ''} />
              <circle cx="82" cy="60" r="7" fill="white" className={isAnimating ? 'buddy-eye-right' : ''} />
            </g>
          )}
          
          {/* Smile */}
          {!isAstronaut && !isPixel && <path d="M58 78C60.6667 82.6667 70 82.6667 72 78" stroke="white" strokeWidth="4" strokeLinecap="round" />}
        </g>
      </svg>
      {isAnimating && (
        <style>{`
          @keyframes buddy-float {
            0%, 100% { transform: translateY(0px) rotate(-2deg); }
            50% { transform: translateY(-6px) rotate(2deg); }
          }
          @keyframes buddy-blink {
            0%, 90%, 100% { transform: scaleY(1); }
            95% { transform: scaleY(0.1); }
          }
          @keyframes orbit {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes sparkle-effect {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.4); opacity: 0.7; }
          }
          .buddy-body {
            transform-origin: 64px 64px;
            animation: buddy-float 5s ease-in-out infinite;
          }
          .buddy-eye-left, .buddy-eye-right {
            transform-origin: center;
            animation: buddy-blink 4s ease-in-out infinite;
          }
          .sparkle-orbit {
            transform-origin: 64px 64px;
            animation: orbit 10s linear infinite;
          }
          .sparkle {
            transform-origin: center;
            animation: sparkle-effect 2s ease-in-out infinite;
          }
          .animate-spin-slow {
             animation: orbit 20s linear infinite;
             transform-origin: center;
          }
          .shadow-glow {
            filter: drop-shadow(0 0 5px rgba(255, 251, 0, 0.8));
          }
        `}</style>
      )}
    </>
  );
};

export default Logo;