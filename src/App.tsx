import { lazy, Suspense, useEffect, useState } from 'react';
import { AdminAuthGate } from './components/AdminAuthGate';
import { InterviewModule } from './components/InterviewModule';
import { TopBar } from './components/TopBar';
import { WelcomeScreen } from './components/WelcomeScreen';

const AdminModule = lazy(() =>
  import('./components/AdminModule').then((m) => ({ default: m.AdminModule }))
);
import {
  createVersionSnapshot,
  loadABCProducts,
  loadABCThresholds,
  loadActiveDraftId,
  loadAdminCredential,
  loadFormState,
  loadInterviews,
  saveABCProducts,
  saveABCThresholds,
  saveActiveDraftId,
  saveAdminCredential,
  saveFormState,
  saveInterviews,
} from './lib/storage';
import type {
  ABCProduct,
  ABCThresholds,
  AdminCredentialRecord,
  FormVersion,
  Interview,
  Question,
  QuestionType,
  Section,
  SyncStatus,
  ViewMode,
} from './types';

function reindexOrders<T extends { id: string; order: number; active: boolean }>(
  items: T[]
): T[] {
  let idx = 0;
  return items.map((item) => {
    if (!item.active) return item;
    const next = { ...item, order: idx };
    idx += 1;
    return next;
  });
}

export default function App() {
  const [view, setView] = useState<ViewMode>('welcome');
  const [sections, setSections] = useState<Section[]>(() => loadFormState().sections);
  const [questions, setQuestions] = useState<Question[]>(() => loadFormState().questions);
  const [versions, setVersions] = useState<FormVersion[]>(() => loadFormState().versions);
  const [interviews, setInterviews] = useState<Interview[]>(() => loadInterviews());
  const [activeDraftId, setActiveDraftId] = useState<string | null>(() => loadActiveDraftId());
  const [resumeDraftOnStart, setResumeDraftOnStart] = useState(false);
  const [abcProducts, setABCProducts] = useState<ABCProduct[]>(() => loadABCProducts());
  const [abcThresholds, setABCThresholds] = useState<ABCThresholds>(() => loadABCThresholds());
  const [adminCred, setAdminCred] = useState<AdminCredentialRecord | null>(() =>
    loadAdminCredential()
  );
  const [adminSessionEmail, setAdminSessionEmail] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('saved');

  const markSaved = (ok: boolean) => {
    setSyncStatus('saving');
    window.setTimeout(() => {
      setSyncStatus(ok ? 'saved' : 'error');
    }, 180);
  };

  // Keep cross-tab browser sync honest when two tabs are open on the same device
  useEffect(() => {
    const onStorage = () => {
      const form = loadFormState();
      setSections(form.sections);
      setQuestions(form.questions);
      setVersions(form.versions);
      setInterviews(loadInterviews());
      setABCProducts(loadABCProducts());
      setABCThresholds(loadABCThresholds());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persistForm = (
    nextSections: Section[],
    nextQuestions: Question[],
    description: string
  ) => {
    const nextVersions = createVersionSnapshot(versions, nextSections, nextQuestions, description);
    setSections(nextSections);
    setQuestions(nextQuestions);
    setVersions(nextVersions);
    const ok = saveFormState(nextSections, nextQuestions, nextVersions);
    markSaved(ok);
  };

  const handleSaveQuestion = (data: {
    id?: string;
    text: string;
    description: string;
    type: QuestionType;
    options: string[];
    sectionId: string;
    required: boolean;
    maxSelect?: number;
    followUpLabel?: string;
    allowUnknown?: boolean;
    scaleMinLabel?: string;
    scaleMaxLabel?: string;
  }) => {
    const now = new Date().toISOString();
    if (data.id) {
      const nextQuestions = questions.map((q) => {
        if (q.id !== data.id) return q;
        return {
          ...q,
          text: data.text,
          description: data.description || undefined,
          type: data.type,
          options: data.options,
          sectionId: data.sectionId,
          required: data.required,
          maxSelect: data.maxSelect,
          followUpLabel: data.followUpLabel,
          allowUnknown: data.allowUnknown,
          scaleMinLabel: data.scaleMinLabel,
          scaleMaxLabel: data.scaleMaxLabel,
          updatedAt: now,
        };
      });
      persistForm(sections, nextQuestions, `Pregunta editada: «${data.text.slice(0, 60)}»`);
    } else {
      const sectionCount = questions.filter(
        (q) => q.active && q.sectionId === data.sectionId
      ).length;
      const newQ: Question = {
        id: `q-${Date.now()}`,
        code: `P${questions.filter((q) => q.active).length + 1}`,
        text: data.text,
        description: data.description || undefined,
        type: data.type,
        options: data.options,
        sectionId: data.sectionId,
        order: sectionCount,
        active: true,
        required: data.required,
        maxSelect: data.maxSelect,
        followUpLabel: data.followUpLabel,
        allowUnknown: data.allowUnknown,
        scaleMinLabel: data.scaleMinLabel,
        scaleMaxLabel: data.scaleMaxLabel,
        createdAt: now,
        updatedAt: now,
      };
      persistForm(sections, [...questions, newQ], `Pregunta agregada: «${data.text.slice(0, 60)}»`);
    }
  };

  const handleDeleteQuestion = (questionId: string) => {
    const target = questions.find((q) => q.id === questionId);
    // Soft-delete to keep historical versions intact
    const nextQuestions = questions.map((q) =>
      q.id === questionId ? { ...q, active: false, updatedAt: new Date().toISOString() } : q
    );
    persistForm(
      sections,
      nextQuestions,
      `Pregunta eliminada del formulario activo: «${target?.text.slice(0, 50) ?? questionId}»`
    );
  };

  const handleMoveQuestionOrder = (questionId: string, direction: 'up' | 'down') => {
    const target = questions.find((q) => q.id === questionId);
    if (!target) return;
    const peers = questions
      .filter((q) => q.active && q.sectionId === target.sectionId)
      .sort((a, b) => a.order - b.order);
    const idx = peers.findIndex((q) => q.id === questionId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= peers.length) return;

    const reordered = [...peers];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    const orderMap = new Map<string, number>();
    reordered.forEach((q, i) => orderMap.set(q.id, i));

    const nextQuestions = questions.map((q) =>
      orderMap.has(q.id) ? { ...q, order: orderMap.get(q.id)!, updatedAt: new Date().toISOString() } : q
    );
    persistForm(sections, nextQuestions, 'Reordenamiento de preguntas');
  };

  const handleMoveQuestionToSection = (
    questionId: string,
    targetSectionId: string,
    targetOrder?: number
  ) => {
    const target = questions.find((q) => q.id === questionId);
    if (!target) return;

    const destPeers = questions
      .filter((q) => q.active && q.sectionId === targetSectionId && q.id !== questionId)
      .sort((a, b) => a.order - b.order);

    const insertIdx =
      targetOrder !== undefined
        ? Math.min(destPeers.length, Math.max(0, targetOrder))
        : destPeers.length;

    const updatedTarget: Question = {
      ...target,
      sectionId: targetSectionId,
      updatedAt: new Date().toISOString(),
    };
    destPeers.splice(insertIdx, 0, updatedTarget);

    const orderMap = new Map<string, number>();
    destPeers.forEach((q, i) => orderMap.set(q.id, i));

    if (target.sectionId !== targetSectionId) {
      const originPeers = questions
        .filter((q) => q.active && q.sectionId === target.sectionId && q.id !== questionId)
        .sort((a, b) => a.order - b.order);
      originPeers.forEach((q, i) => orderMap.set(q.id, i));
    }

    const nextQuestions = questions.map((q) => {
      if (q.id === questionId) {
        return { ...updatedTarget, order: orderMap.get(q.id) ?? 0 };
      }
      if (orderMap.has(q.id)) {
        return { ...q, order: orderMap.get(q.id)! };
      }
      return q;
    });

    const secName = sections.find((s) => s.id === targetSectionId)?.name ?? '';
    persistForm(
      sections,
      nextQuestions,
      target.sectionId === targetSectionId
        ? 'Pregunta reordenada'
        : `Pregunta movida a la sección «${secName}»`
    );
  };

  const handleAddSection = (name: string, description: string) => {
    const activeCount = sections.filter((s) => s.active).length;
    const newSec: Section = {
      id: `sec-${Date.now()}`,
      name,
      description: description || undefined,
      order: activeCount,
      active: true,
    };
    persistForm(sections.concat(newSec), questions, `Sección creada: «${name}»`);
  };

  const handleRenameSection = (sectionId: string, name: string) => {
    const nextSections = sections.map((s) => (s.id === sectionId ? { ...s, name } : s));
    persistForm(nextSections, questions, `Sección renombrada a «${name}»`);
  };

  const handleMoveSectionOrder = (sectionId: string, direction: 'up' | 'down') => {
    const activeList = [...sections].filter((s) => s.active).sort((a, b) => a.order - b.order);
    const idx = activeList.findIndex((s) => s.id === sectionId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= activeList.length) return;

    const [moved] = activeList.splice(idx, 1);
    activeList.splice(swapIdx, 0, moved);
    const reindexed = reindexOrders(activeList);
    const inactive = sections.filter((s) => !s.active);
    persistForm([...reindexed, ...inactive], questions, 'Reordenamiento de secciones');
  };

  const handleDeleteEmptySection = (sectionId: string) => {
    const target = sections.find((s) => s.id === sectionId);
    const hasActiveQs = questions.some((q) => q.active && q.sectionId === sectionId);
    if (hasActiveQs) return;
    const nextSections = sections.map((s) =>
      s.id === sectionId ? { ...s, active: false } : s
    );
    persistForm(nextSections, questions, `Sección vacía eliminada: «${target?.name ?? sectionId}»`);
  };

  const handleRestoreVersion = (version: FormVersion) => {
    const clonedSections = JSON.parse(JSON.stringify(version.sections)) as Section[];
    const clonedQuestions = JSON.parse(JSON.stringify(version.questions)) as Question[];
    persistForm(
      clonedSections,
      clonedQuestions,
      `Restauración desde la versión v${version.versionNumber}`
    );
  };

  const handleSaveDraft = (draft: Interview) => {
    setInterviews((prev) => {
      const exists = prev.some((i) => i.id === draft.id);
      const next = exists ? prev.map((i) => (i.id === draft.id ? draft : i)) : [draft, ...prev];
      saveInterviews(next);
      return next;
    });
    setActiveDraftId(draft.id);
    saveActiveDraftId(draft.id);
  };

  const handleSubmitInterview = (completed: Interview) => {
    setInterviews((prev) => {
      const exists = prev.some((i) => i.id === completed.id);
      const next = exists
        ? prev.map((i) => (i.id === completed.id ? completed : i))
        : [completed, ...prev];
      saveInterviews(next);
      return next;
    });
    setActiveDraftId(null);
    saveActiveDraftId(null);
    setResumeDraftOnStart(false);
  };

  const handleDeleteInterview = (id: string) => {
    setInterviews((prev) => {
      const next = prev.filter((i) => i.id !== id);
      saveInterviews(next);
      return next;
    });
    if (activeDraftId === id) {
      setActiveDraftId(null);
      saveActiveDraftId(null);
    }
  };

  const handleChangeABCProducts = (next: ABCProduct[]) => {
    setABCProducts(next);
    const ok = saveABCProducts(next);
    markSaved(ok);
  };

  const handleChangeABCThresholds = (next: ABCThresholds) => {
    setABCThresholds(next);
    const ok = saveABCThresholds(next);
    markSaved(ok);
  };

  const activeDraft =
    interviews.find((i) => i.id === activeDraftId && i.status === 'in_progress') || null;
  const activeSectionCount = sections.filter((s) => s.active).length;
  const activeQuestionCount = questions.filter((q) => q.active).length;
  const latestVersion = versions[0] || { id: 'ver-1', versionNumber: 1 };

  return (
    <div className="min-h-screen flex flex-col bg-[#fcf9f6] text-[#342923]">
      <TopBar
        view={view}
        onNavigate={(nextView) => {
          if (nextView === 'interview') {
            setResumeDraftOnStart(false);
          }
          setView(nextView);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <div className="flex-1">
        {view === 'welcome' && (
          <WelcomeScreen
            sectionCount={activeSectionCount}
            questionCount={activeQuestionCount}
            versionNumber={latestVersion.versionNumber}
            hasDraft={Boolean(activeDraft)}
            onStartInterview={() => {
              setResumeDraftOnStart(false);
              setView('interview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onResumeDraft={() => {
              setResumeDraftOnStart(true);
              setView('interview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAdmin={() => {
              setView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {(view === 'interview' || view === 'preview') && (
          <InterviewModule
            key={
              view === 'preview'
                ? `preview-${latestVersion.id}`
                : resumeDraftOnStart && activeDraft
                ? `draft-${activeDraft.id}`
                : 'new-interview'
            }
            sections={sections}
            questions={questions}
            versionNumber={latestVersion.versionNumber}
            versionId={latestVersion.id}
            initialDraft={view === 'preview' || !resumeDraftOnStart ? null : activeDraft}
            previewMode={view === 'preview'}
            onSaveDraft={handleSaveDraft}
            onSubmitInterview={handleSubmitInterview}
            onExit={() => {
              setView(view === 'preview' ? 'admin' : 'welcome');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'admin' &&
          (!adminSessionEmail ? (
            <AdminAuthGate
              credential={adminCred}
              onSaveCredential={(record) => {
                saveAdminCredential(record);
                setAdminCred(record);
              }}
              onAuthenticated={(email) => setAdminSessionEmail(email)}
              onBack={() => setView('welcome')}
            />
          ) : (
            <Suspense
              fallback={
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-sm text-[#6b5b51]">
                  Cargando panel de administración...
                </div>
              }
            >
              <AdminModule
                adminEmail={adminSessionEmail}
                sections={sections}
                questions={questions}
                versions={versions}
                interviews={interviews}
                abcProducts={abcProducts}
                abcThresholds={abcThresholds}
                syncStatus={syncStatus}
                onSaveQuestion={handleSaveQuestion}
                onDeleteQuestion={handleDeleteQuestion}
                onMoveQuestionOrder={handleMoveQuestionOrder}
                onMoveQuestionToSection={handleMoveQuestionToSection}
                onAddSection={handleAddSection}
                onRenameSection={handleRenameSection}
                onMoveSectionOrder={handleMoveSectionOrder}
                onDeleteEmptySection={handleDeleteEmptySection}
                onRestoreVersion={handleRestoreVersion}
                onDeleteInterview={handleDeleteInterview}
                onChangeABCProducts={handleChangeABCProducts}
                onChangeABCThresholds={handleChangeABCThresholds}
                onOpenPreview={() => {
                  setView('preview');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSignOut={() => {
                  setAdminSessionEmail(null);
                  setView('welcome');
                }}
              />
            </Suspense>
          ))}
      </div>
    </div>
  );
}
