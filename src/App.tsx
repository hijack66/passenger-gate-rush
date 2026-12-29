import { useCallback, useEffect, useRef, useState } from 'react';
import { BriefingModal } from './components/BriefingModal';
import { DeparturesBoardScreen } from './components/DeparturesBoardScreen';
import { GameplayHUD } from './components/GameplayHUD';
import { GateTransition } from './components/GateTransition';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { SettingsModal } from './components/SettingsModal';
import { StartScreen } from './components/StartScreen';
import { StudioIntro } from './components/StudioIntro';
import { audio } from './game/audio';
import { GateScene } from './game/GateScene';
import { AIRPORTS, ENDLESS_STAGE } from './game/stages';
import {
  createInitialSave,
  loadSave,
  persistSave,
  recordStageResult,
} from './game/storage';
import type {
  GameplayPhase,
  GameScreen,
  HudSnapshot,
  SaveData,
  Settings,
  StageResult,
} from './game/types';

const EMPTY_HUD: HudSnapshot = {
  score: 0,
  chain: 0,
  bestChain: 0,
  passesLeft: 3,
  rippingPassIndex: null,
  boarded: 0,
  processed: 0,
  totalPassengers: 14,
  progress: 0,
  queueCount: 0,
  queueCapacity: 6,
  crowded: false,
  feverActive: false,
  finalRushActive: false,
  expressCharge: 0,
  expressActive: false,
  expressLeft: 0,
  twistActive: 'none',
  isEndless: false,
  isBoss: false,
  coinsEarnedSoFar: 0,
  securityPending: false,
  selectedId: null,
  bannerText: null,
  bannerTone: 'normal',
  tags: [],
  gateSigns: [],
  departures: [],
  securityAnchor: null,
  popups: [],
};

export function App() {
  const [screen, setScreen] = useState<GameScreen>('intro');
  const [phase, setPhase] = useState<GameplayPhase>('briefing');
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [selectedStage, setSelectedStage] = useState<number>(() => loadSave().unlockedStage);
  const [activeEndless, setActiveEndless] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(EMPTY_HUD);
  const [result, setResult] = useState<StageResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [transitionActive, setTransitionActive] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState('');

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<GateScene | null>(null);
  const selectedStageRef = useRef(selectedStage);
  selectedStageRef.current = selectedStage;
  const activeEndlessRef = useRef(activeEndless);
  activeEndlessRef.current = activeEndless;
  const saveRef = useRef(save);
  saveRef.current = save;

  const airport = AIRPORTS[Math.max(0, selectedStage - 1)];
  const activeAirport = activeEndless ? ENDLESS_STAGE : airport;

  useEffect(() => {
    audio.configure(save.settings.sfxEnabled, save.settings.musicEnabled);
  }, [save.settings.sfxEnabled, save.settings.musicEnabled]);

  const runTransition = useCallback((label: string, fn: () => void, chime = false) => {
    audio.unlock();
    if (chime) audio.playAirportChime(0, 0.24);
    else audio.playWhoosh();
    setTransitionLabel(label);
    setTransitionActive(true);
    window.setTimeout(() => fn(), 380);
    window.setTimeout(() => setTransitionActive(false), 820);
  }, []);

  // Mount Three.js terminal scene during gameplay
  useEffect(() => {
    if (screen !== 'playing' || !canvasMountRef.current) return;
    const ap = activeEndlessRef.current
      ? ENDLESS_STAGE
      : AIRPORTS[Math.max(0, selectedStageRef.current - 1)];

    const gs = new GateScene(canvasMountRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onStageComplete: (res) => {
        const isEnd = activeEndlessRef.current;
        const stageNum = selectedStageRef.current;
        const curAp = isEnd ? ENDLESS_STAGE : AIRPORTS[Math.max(0, stageNum - 1)];
        const updated = recordStageResult(saveRef.current, curAp.id, stageNum, res);
        saveRef.current = updated.save;
        setSave(updated.save);
        const fullResult: StageResult = {
          ...res,
          newUnlock: updated.newUnlock,
          newRecord: updated.newRecord,
        };
        setResult(fullResult);
        setPhase(res.won ? 'won' : 'lost');
      },
    });
    sceneRef.current = gs;
    gs.setSettings(saveRef.current.settings.reduceMotion);
    gs.configureStage(ap);
    return () => {
      gs.dispose();
      sceneRef.current = null;
    };
  }, [screen]);

  useEffect(() => {
    sceneRef.current?.setSettings(save.settings.reduceMotion);
  }, [save.settings.reduceMotion]);

  useEffect(() => {
    const color =
      screen === 'intro'
        ? '#000000'
        : screen === 'playing'
          ? activeAirport.theme.bgTop
          : screen === 'start'
            ? '#24cfa6'
            : '#4cc4ff';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', color);
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
  }, [screen, activeAirport.theme.bgTop]);

  const handleSaveName = useCallback((name: string) => {
    const clean = name.slice(0, 22);
    setSave((prev) => {
      const next = { ...prev, playerName: clean };
      persistSave(next);
      return next;
    });
  }, []);

  const enterAirport = useCallback(
    (stageNum: number) => {
      const clamped = Math.max(1, Math.min(AIRPORTS.length, stageNum));
      const ap = AIRPORTS[clamped - 1];
      setActiveEndless(false);
      activeEndlessRef.current = false;
      setSelectedStage(clamped);
      selectedStageRef.current = clamped;
      setResult(null);
      setPhase('briefing');
      runTransition(`Opening Terminal · ${ap.city}`, () => {
        setScreen('playing');
        sceneRef.current?.configureStage(ap);
      });
    },
    [runTransition],
  );

  const enterEndless = useCallback(() => {
    if (saveRef.current.unlockedStage < 2) return;
    setActiveEndless(true);
    activeEndlessRef.current = true;
    setResult(null);
    setPhase('briefing');
    runTransition('Opening Endless Concourse', () => {
      setScreen('playing');
      sceneRef.current?.configureStage(ENDLESS_STAGE);
    });
  }, [runTransition]);

  const openBoard = useCallback(() => {
    setActiveEndless(false);
    activeEndlessRef.current = false;
    runTransition('Returning to Departures', () => {
      setScreen('board');
      setPhase('briefing');
      setResult(null);
      audio.setMusicMode('ambient');
    });
  }, [runTransition]);

  const handleStartShift = () => {
    audio.unlock();
    audio.playClick();
    setPhase('active');
    sceneRef.current?.startStage();
  };

  const handlePause = () => {
    audio.playClick();
    setPhase('paused');
    sceneRef.current?.pause();
  };

  const handleResume = () => {
    audio.playClick();
    setPhase('active');
    sceneRef.current?.resume();
  };

  const handleRestart = () => {
    audio.unlock();
    audio.playClick();
    setResult(null);
    setPhase('active');
    sceneRef.current?.restartStage();
  };

  const handleSettingsChange = (next: Settings) => {
    audio.unlock();
    audio.playClick();
    setSave((prev) => {
      const updated = { ...prev, settings: next };
      persistSave(updated);
      return updated;
    });
  };

  const handleResetProgress = () => {
    audio.playPaperRip();
    const fresh = createInitialSave();
    fresh.settings = { ...save.settings };
    fresh.playerName = save.playerName;
    persistSave(fresh);
    saveRef.current = fresh;
    setSave(fresh);
    setSelectedStage(1);
    setActiveEndless(false);
  };

  return (
    <div className="app-shell">
      {screen === 'intro' && <StudioIntro onDone={() => setScreen('start')} />}

      {screen === 'start' && (
        <StartScreen
          playerName={save.playerName}
          onSaveName={handleSaveName}
          onOpenSettings={() => {
            audio.unlock();
            audio.playClick();
            setSettingsOpen(true);
          }}
          onStart={() => {
            runTransition(
              'Loading Departures Board',
              () => {
                setScreen('board');
                audio.setMusicMode('ambient');
              },
              true,
            );
          }}
        />
      )}

      {screen === 'board' && (
        <DeparturesBoardScreen
          selectedStage={selectedStage}
          unlockedStage={save.unlockedStage}
          coins={save.coins}
          xp={save.xp}
          totalBoarded={save.totalBoarded}
          endlessBestScore={save.endlessBestScore}
          stageRecords={save.stages}
          onSelectStage={(s) => {
            audio.unlock();
            audio.playClick();
            setSelectedStage(s);
          }}
          onOpenAirport={enterAirport}
          onStartEndless={enterEndless}
          onOpenSettings={() => {
            audio.unlock();
            audio.playClick();
            setSettingsOpen(true);
          }}
        />
      )}

      {screen === 'playing' && (
        <>
          <div ref={canvasMountRef} className="scene-layer" />

          <GameplayHUD
            hud={hud}
            airport={activeAirport}
            colorblindShapes={save.settings.colorblindShapes}
            isInteractive={phase === 'active'}
            onPause={handlePause}
            onGateTap={(gateId) => {
              audio.unlock();
              sceneRef.current?.directSelectedToGate(gateId);
            }}
            onPassengerTap={(id) => {
              audio.unlock();
              sceneRef.current?.selectPassenger(id);
            }}
            onPassengerHover={(id) => {
              sceneRef.current?.setHoveredPassenger(id);
            }}
            onSendSecurity={() => {
              audio.unlock();
              sceneRef.current?.sendActiveToSecurity();
            }}
            onActivateExpress={() => {
              audio.unlock();
              sceneRef.current?.activateExpressLane();
            }}
          />

          {phase === 'briefing' && (
            <BriefingModal
              airport={activeAirport}
              playerName={save.playerName}
              colorblindShapes={save.settings.colorblindShapes}
              onStart={handleStartShift}
              onBack={openBoard}
            />
          )}

          {phase === 'paused' && !settingsOpen && (
            <PauseModal
              airport={activeAirport}
              onResume={handleResume}
              onRestart={handleRestart}
              onSettings={() => {
                audio.playClick();
                setSettingsOpen(true);
              }}
              onBoard={openBoard}
            />
          )}

          {(phase === 'won' || phase === 'lost') && result && (
            <ResultModal
              airport={activeAirport}
              result={result}
              onRetry={handleRestart}
              onNext={() => enterAirport(activeAirport.stage + 1)}
              onBoard={openBoard}
            />
          )}
        </>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={save.settings}
          playerName={save.playerName}
          onChangeName={handleSaveName}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onClose={() => {
            audio.playClick();
            setSettingsOpen(false);
          }}
        />
      )}

      <GateTransition active={transitionActive} label={transitionLabel} />
    </div>
  );
}

export default App;
