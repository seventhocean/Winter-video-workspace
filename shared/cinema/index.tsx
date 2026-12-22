import React from "react";
import {
  AbsoluteFill,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export {shotTiming} from "../../scripts/shot-timing.mjs";

export const CINEMA_COLORS = {
  bg: "#0A0C10",
  surface: "#12151C",
  surfaceElevated: "#181C26",
  border: "rgba(255, 255, 255, 0.10)",
  borderStrong: "rgba(255, 255, 255, 0.20)",
  text: "#F2F4F8",
  textSecondary: "#A7B0BF",
  textMuted: "#6F7889",
  warm: "#D4A373",
  accent: "#5FA8FF",
  green: "#5AC487",
  danger: "#E06370",
  orange: "#FF6B35",
} as const;

export const CINEMA_FONTS = {
  display:
    '"PingFang SC", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif',
  body: '"PingFang SC", "SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif',
  mono: '"SF Mono", ui-monospace, Menlo, Monaco, Consolas, monospace',
} as const;

export interface CaptionEntry {
  text: string;
  startFrame: number;
  endFrame: number;
}

/** 可选点阵背景。由调用方提供素材和相机参数，无素材时回退到渐变。 */
export const DotMatrixStage: React.FC<{
  cameraX?: number;
  cameraY?: number;
  cameraScale?: number;
  ambientVideo?: string;
  ambientStartFrom?: number;
  ambientLoopDuration?: number;
  ambientImage?: string;
  warmTint?: boolean;
}> = ({
  cameraX = 0,
  cameraY = 0,
  cameraScale = 1,
  ambientVideo,
  ambientStartFrom = 0,
  ambientLoopDuration = 540,
  ambientImage,
  warmTint = false,
}) => {
  return (
    <AbsoluteFill style={{backgroundColor: CINEMA_COLORS.bg, overflow: "hidden"}}>
      {ambientVideo ? (
        <Loop durationInFrames={ambientLoopDuration}>
          <OffthreadVideo
            src={staticFile(ambientVideo)}
            muted
            startFrom={ambientStartFrom}
            style={{
              position: "absolute",
              inset: -80,
              width: "calc(100% + 160px)",
              height: "calc(100% + 160px)",
              objectFit: "cover",
              filter: "blur(68px) brightness(0.26) saturate(1.18)",
              transform: "scale(1.08)",
            }}
          />
        </Loop>
      ) : null}

      {!ambientVideo && ambientImage ? (
        <Img
          src={staticFile(ambientImage)}
          style={{
            position: "absolute",
            inset: -80,
            width: "calc(100% + 160px)",
            height: "calc(100% + 160px)",
            objectFit: "cover",
            filter: "blur(68px) brightness(0.25) saturate(1.12)",
            transform: "scale(1.08)",
          }}
        />
      ) : null}

      {!ambientVideo && !ambientImage ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: warmTint
              ? "radial-gradient(ellipse 75% 60% at 50% 42%, rgba(212, 163, 115, 0.16) 0%, rgba(10, 12, 16, 0) 72%)"
              : "radial-gradient(ellipse 75% 60% at 50% 42%, rgba(72, 98, 148, 0.16) 0%, rgba(10, 12, 16, 0) 72%)",
          }}
        />
      ) : null}

      {/* 点阵跟随相机偏移 */}
      <div
        style={{
          position: "absolute",
          inset: -120,
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.20) 1.5px, transparent 1.6px)",
          backgroundSize: "58px 58px",
          transform: `translate(${cameraX * 0.25}px, ${cameraY * 0.25}px) scale(${cameraScale})`,
          maskImage:
            "radial-gradient(ellipse 84% 78% at 50% 50%, rgba(0,0,0,0.90) 30%, rgba(0,0,0,0.16) 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 84% 78% at 50% 50%, rgba(0,0,0,0.90) 30%, rgba(0,0,0,0.16) 100%)",
        }}
      />

      {/* 边缘暗角 */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(10,12,16,0) 44%, rgba(6,7,10,0.68) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** 右上角署名 */
export const CornerCredit: React.FC<{dotColor?: string}> = ({dotColor = CINEMA_COLORS.warm}) => (
  <div
    style={{
      position: "absolute",
      top: 28,
      right: 42,
      zIndex: 45,
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      fontFamily: CINEMA_FONTS.body,
      fontSize: 17,
      fontWeight: 500,
      color: "rgba(255,255,255,0.62)",
      letterSpacing: "0.02em",
      pointerEvents: "none",
    }}
  >
    <span style={{width: 6, height: 6, borderRadius: "50%", backgroundColor: dotColor}} />
    <span style={{color: "rgba(255,255,255,0.88)", fontWeight: 600}}>Winter</span>
    <span>出品</span>
  </div>
);

/** 左上角章节标记 */
export const ChapterMark: React.FC<{
  code: string;
  title: string;
  accent?: string;
  opacity?: number;
}> = ({code, title, accent = CINEMA_COLORS.warm, opacity = 1}) => (
  <div
    style={{
      position: "absolute",
      top: 28,
      left: 52,
      zIndex: 45,
      display: "flex",
      alignItems: "baseline",
      gap: 14,
      opacity,
      pointerEvents: "none",
    }}
  >
    <span
      style={{
        fontFamily: CINEMA_FONTS.mono,
        fontSize: 15,
        fontWeight: 700,
        color: accent,
        letterSpacing: "0.10em",
      }}
    >
      {code}
    </span>
    <span
      style={{
        fontFamily: CINEMA_FONTS.display,
        fontSize: 26,
        fontWeight: 600,
        color: "rgba(242, 244, 248, 0.92)",
        letterSpacing: "-0.01em",
      }}
    >
      {title}
    </span>
  </div>
);

/** 无框字幕，时间相对当前 Sequence */
export const CinemaCaptionBar: React.FC<{
  captions: CaptionEntry[];
  hideAfterFrame?: number;
}> = ({captions, hideAfterFrame}) => {
  const frame = useCurrentFrame();
  if (hideAfterFrame !== undefined && frame >= hideAfterFrame) return null;
  const active = captions.find((c) => frame >= c.startFrame && frame < c.endFrame);
  if (!active) return null;

  const local = frame - active.startFrame;
  const opacity = interpolate(local, [0, 4], [0, 1], {extrapolateRight: "clamp"});

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 34,
        display: "flex",
        justifyContent: "center",
        zIndex: 60,
        pointerEvents: "none",
        opacity,
      }}
    >
      <div
        style={{
          maxWidth: 1480,
          padding: "4px 16px",
          color: "rgba(245, 247, 250, 0.95)",
          fontFamily: CINEMA_FONTS.body,
          fontSize: 34,
          fontWeight: 500,
          lineHeight: 1.35,
          letterSpacing: "0.02em",
          textAlign: "center",
          textShadow: "0 2px 14px rgba(0,0,0,0.95), 0 1px 4px rgba(0,0,0,0.98)",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

/** 透视画框。角度、推拉与位移由调用方逐帧传入。 */
export const TiltFrame3D: React.FC<{
  children: React.ReactNode;
  rotateY?: number;
  rotateX?: number;
  scale?: number;
  translateX?: number;
  translateY?: number;
  opacity?: number;
  chromeTitle?: string;
  chromeBadge?: string;
  chromeBadgeColor?: string;
  borderRadius?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  rotateY = 0,
  rotateX = 0,
  scale = 1,
  translateX = 0,
  translateY = 0,
  opacity = 1,
  chromeTitle,
  chromeBadge,
  chromeBadgeColor = CINEMA_COLORS.warm,
  borderRadius = 20,
  style,
}) => {
  return (
    <div
      style={{
        borderRadius,
        overflow: "hidden",
        border: `1px solid ${CINEMA_COLORS.borderStrong}`,
        boxShadow: "0 36px 96px rgba(0,0,0,0.75)",
        backgroundColor: "#0E1015",
        display: "flex",
        flexDirection: "column",
        transform: `perspective(1400px) translate3d(${translateX}px, ${translateY}px, 0) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
        opacity,
        ...style,
      }}
    >
      {chromeTitle ? (
        <div
          style={{
            height: 36,
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "rgba(255,255,255,0.035)",
            borderBottom: `1px solid ${CINEMA_COLORS.border}`,
            flexShrink: 0,
          }}
        >
          <div style={{display: "flex", gap: 7}}>
            <span
              style={{width: 10, height: 10, borderRadius: "50%", backgroundColor: "#FF5F56"}}
            />
            <span
              style={{width: 10, height: 10, borderRadius: "50%", backgroundColor: "#FFBD2E"}}
            />
            <span
              style={{width: 10, height: 10, borderRadius: "50%", backgroundColor: "#27C93F"}}
            />
          </div>
          <span
            style={{
              fontFamily: CINEMA_FONTS.mono,
              fontSize: 13,
              color: CINEMA_COLORS.textSecondary,
            }}
          >
            {chromeTitle}
          </span>
          {chromeBadge ? (
            <span
              style={{
                fontFamily: CINEMA_FONTS.mono,
                fontSize: 12,
                fontWeight: 600,
                color: chromeBadgeColor,
              }}
            >
              {chromeBadge}
            </span>
          ) : (
            <span style={{width: 48}} />
          )}
        </div>
      ) : null}
      <div style={{flex: 1, position: "relative", overflow: "hidden"}}>{children}</div>
    </div>
  );
};

export interface CursorWaypoint {
  frame: number;
  x: number;
  y: number;
  click?: boolean;
}

/** 按关键帧线性移动。嵌套分镜可传入与路径同一时间基准的局部帧。 */
export const VirtualCursor: React.FC<{
  waypoints: CursorWaypoint[];
  localFrame?: number;
  accent?: string;
}> = ({waypoints, localFrame, accent = CINEMA_COLORS.warm}) => {
  const sequenceFrame = useCurrentFrame();
  const frame = localFrame ?? sequenceFrame;
  if (waypoints.length === 0) return null;

  const frames = waypoints.map((w) => w.frame);
  const xs = waypoints.map((w) => w.x);
  const ys = waypoints.map((w) => w.y);

  const x =
    waypoints.length === 1
      ? xs[0]
      : interpolate(frame, frames, xs, {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const y =
    waypoints.length === 1
      ? ys[0]
      : interpolate(frame, frames, ys, {extrapolateLeft: "clamp", extrapolateRight: "clamp"});

  // 点击后的 24 帧内绘制涟漪
  let pressScale = 1;
  let rippleProgress = -1;
  for (const w of waypoints) {
    if (!w.click) continue;
    const dt = frame - w.frame;
    if (dt >= 0 && dt <= 24) {
      if (dt < 5) pressScale = interpolate(dt, [0, 5], [1, 0.82]);
      else if (dt < 12) pressScale = interpolate(dt, [5, 12], [0.82, 1]);
      rippleProgress = dt / 24;
    }
  }

  const appearOpacity = interpolate(frame, [frames[0] - 8, frames[0]], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        zIndex: 50,
        pointerEvents: "none",
        opacity: appearOpacity,
      }}
    >
      {rippleProgress >= 0 ? (
        <div
          style={{
            position: "absolute",
            left: -26,
            top: -26,
            width: 52,
            height: 52,
            borderRadius: "50%",
            border: `2.5px solid ${accent}`,
            opacity: interpolate(rippleProgress, [0, 1], [0.92, 0]),
            transform: `scale(${interpolate(rippleProgress, [0, 1], [0.35, 1.85])})`,
          }}
        />
      ) : null}

      <svg
        width="32"
        height="36"
        viewBox="0 0 28 32"
        style={{
          transform: `scale(${pressScale})`,
          transformOrigin: "2px 2px",
          filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.65))",
        }}
      >
        <path
          d="M3 2 L3 25 L9.5 19.2 L14.2 29 L18.2 27.1 L13.4 17.5 L22.5 17.5 Z"
          fill="#F5F7FA"
          stroke="#0A0C10"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/** 机械按键的按下和松开两种状态 */
export const PhysicalKeycap: React.FC<{
  label: string;
  pressed: boolean;
  width?: number;
  height?: number;
  fontSize?: number;
  accent?: string;
}> = ({label, pressed, width = 148, height = 104, fontSize = 32, accent = CINEMA_COLORS.text}) => {
  const {fps} = useVideoConfig();
  const pressP = spring({frame: pressed ? 8 : 0, fps, config: {damping: 18, stiffness: 260}});
  const down = pressed ? pressP : 0;

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 18,
        backgroundColor: pressed ? accent : CINEMA_COLORS.surfaceElevated,
        border: `1.5px solid ${pressed ? accent : CINEMA_COLORS.borderStrong}`,
        boxShadow: pressed ? "0 3px 0 #5C6270" : "0 10px 0 #07080B, 0 22px 44px rgba(0,0,0,0.68)",
        transform: `translateY(${down * 7}px)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: CINEMA_FONTS.mono,
        fontSize,
        fontWeight: 700,
        color: pressed ? CINEMA_COLORS.bg : CINEMA_COLORS.text,
      }}
    >
      {label}
    </div>
  );
};
