'use client'

import { useState, useEffect } from 'react'

type Step = {
  id: string
  title: string
  description: string
  action: string
  href: string
  completed: boolean
}

interface OnboardingChecklistProps {
  userId: string | null
  hasTransactions: boolean
  hasWebhook: boolean
  onComplete: () => void
}

export default function OnboardingChecklist({
  userId,
  hasTransactions,
  hasWebhook,
  onComplete,
}: OnboardingChecklistProps) {
  const [dismissed, setDismissed] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('flash_onboarding_dismissed')
    if (stored === 'true') setDismissed(true)

    const storedStep = localStorage.getItem('flash_onboarding_step')
    if (storedStep) setCurrentStep(parseInt(storedStep, 10))
  }, [])

  const steps: Step[] = [
    {
      id: 'profile',
      title: 'Completer votre profil',
      description: 'Ajoutez vos informations personnelles et configurez votre adresse Lightning.',
      action: userId ? 'Voir mon profil' : 'Creer un compte',
      href: userId ? '/profil' : '/register',
      completed: !!userId,
    },
    {
      id: 'test_payment',
      title: 'Faire un paiement test',
      description: 'Testez le flux de paiement en mode demo avant d\'activer votre boutique.',
      action: 'Creer un paiement test',
      href: '/paiements',
      completed: hasTransactions,
    },
    {
      id: 'webhook',
      title: 'Configurer les webhooks',
      description: 'Recevez des notifications en temps reel quand un paiement est confirme.',
      action: 'Configurer les webhooks',
      href: '/webhooks',
      completed: hasWebhook,
    },
  ]

  const completedCount = steps.filter(s => s.completed).length
  const progressPercent = Math.round((completedCount / steps.length) * 100)

  // Sauvegarder l'etape courante
  useEffect(() => {
    const firstIncomplete = steps.findIndex(s => !s.completed)
    const stepIndex = firstIncomplete === -1 ? steps.length : firstIncomplete
    setCurrentStep(stepIndex)
    localStorage.setItem('flash_onboarding_step', stepIndex.toString())
  }, [hasTransactions, hasWebhook, userId])

  const allCompleted = completedCount === steps.length

  if (dismissed && !allCompleted) return null

  return (
    <div className="bg-white border border-gray-100 rounded-xl overflow-hidden mb-5">
      {/* Header */}
      <div className="bg-[#f8f9ff] border-b border-[#e8eaff] px-5 py-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className="text-sm font-bold text-gray-900">
              {allCompleted ? 'Configuration terminee' : 'Configuration de votre boutique'}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {allCompleted
                ? 'Votre boutique est prete a accepter des paiements.'
                : `Etape ${Math.min(currentStep + 1, steps.length)} sur ${steps.length} -- Suivez ces etapes pour activer votre boutique.`
              }
            </p>
          </div>
          {!allCompleted && (
            <button
              onClick={() => {
                setDismissed(true)
                localStorage.setItem('flash_onboarding_dismissed', 'true')
              }}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              Masquer
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-3 bg-gray-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-500 ${
              allCompleted ? 'bg-green-500' : 'bg-[#1C28F0]'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-[10px] text-gray-400 mt-1.5 font-semibold uppercase tracking-wide">
          {completedCount}/{steps.length} etapes completees
        </p>
      </div>

      {/* Steps */}
      <div className="divide-y divide-gray-50">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`px-5 py-3.5 transition-colors ${
              step.completed
                ? 'bg-gray-50/50'
                : index === currentStep
                ? 'bg-[#f8f9ff]'
                : ''
            }`}
          >
            <div className="flex items-start gap-3">
              {/* Status indicator */}
              <div className="shrink-0 mt-0.5">
                {step.completed ? (
                  <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                ) : index === currentStep ? (
                  <div className="w-5 h-5 rounded-full bg-[#1C28F0] flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white">{index + 1}</span>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full border-2 border-gray-200 flex items-center justify-center">
                    <span className="text-[10px] font-semibold text-gray-400">{index + 1}</span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`text-sm font-semibold ${
                    step.completed ? 'text-gray-400 line-through' : 'text-gray-900'
                  }`}>
                    {step.title}
                  </h3>
                  {!step.completed && (
                    <a
                      href={step.href}
                      className="text-[10px] font-semibold text-[#1C28F0] hover:underline whitespace-nowrap"
                    >
                      {step.action}
                    </a>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  {step.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Completion message */}
      {allCompleted && (
        <div className="px-5 py-4 bg-green-50 border-t border-green-100">
          <p className="text-xs text-green-700 font-medium">
            Votre boutique est configuree et prete a accepter des paiements.
          </p>
          <button
            onClick={onComplete}
            className="mt-2 text-[10px] font-semibold text-green-700 hover:underline"
          >
            Fermer cette checklist
          </button>
        </div>
      )}
    </div>
  )
}
