'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { tourDefinitions } from '../../lib/tourSteps';
import { X, ChevronRight, ChevronLeft, Sparkles, Check, HelpCircle } from 'lucide-react';

export default function GuidedTour() {
  const { user, role, isTourActive, closeTour, completeTour } = useAuth();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0, placement: 'bottom' });
  const [validSteps, setValidSteps] = useState([]);
  const tooltipRef = useRef(null);

  const rawSteps = tourDefinitions[role || 'student'] || tourDefinitions.student;

  // Find all steps that actually exist on DOM
  const computeValidSteps = useCallback(() => {
    if (typeof document === 'undefined') return [];
    return rawSteps.filter(step => {
      const el = document.getElementById(step.targetId);
      return el !== null;
    });
  }, [rawSteps]);

  // Reset or initialize on activation
  useEffect(() => {
    if (isTourActive) {
      const steps = computeValidSteps();
      setValidSteps(steps);
      setCurrentStepIndex(0);
    }
  }, [isTourActive, computeValidSteps]);

  // Update position for current step
  const updatePosition = useCallback(() => {
    if (!isTourActive || validSteps.length === 0) return;

    const currentStep = validSteps[currentStepIndex];
    if (!currentStep) return;

    const el = document.getElementById(currentStep.targetId);
    if (!el) {
      // Step missing, auto-advance or finish
      if (currentStepIndex < validSteps.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
      } else {
        completeTour();
      }
      return;
    }

    // Scroll into view smoothly
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });

    const rect = el.getBoundingClientRect();
    setTargetRect(rect);

    // Calculate tooltip coordinates safely within viewport
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const tooltipWidth = 360;
    const tooltipHeight = 180;
    const gap = 16;

    let top = 0;
    let left = 0;
    let placement = currentStep.position || 'bottom';

    if (placement === 'bottom') {
      top = rect.bottom + gap;
      left = rect.left + rect.width / 2 - tooltipWidth / 2;

      // Check vertical overflow
      if (top + tooltipHeight > viewportHeight - 20) {
        top = rect.top - tooltipHeight - gap;
        placement = 'top';
      }
    } else if (placement === 'top') {
      top = rect.top - tooltipHeight - gap;
      left = rect.left + rect.width / 2 - tooltipWidth / 2;

      if (top < 20) {
        top = rect.bottom + gap;
        placement = 'bottom';
      }
    } else if (placement === 'left') {
      top = rect.top + rect.height / 2 - tooltipHeight / 2;
      left = rect.left - tooltipWidth - gap;

      if (left < 20) {
        top = rect.bottom + gap;
        left = rect.left;
        placement = 'bottom';
      }
    } else {
      top = rect.top + rect.height / 2 - tooltipHeight / 2;
      left = rect.right + gap;

      if (left + tooltipWidth > viewportWidth - 20) {
        top = rect.bottom + gap;
        left = rect.left;
        placement = 'bottom';
      }
    }

    // Keep horizontally within bounds
    left = Math.max(20, Math.min(left, viewportWidth - tooltipWidth - 20));
    top = Math.max(20, Math.min(top, viewportHeight - tooltipHeight - 20));

    setTooltipPos({ top, left, placement });
  }, [isTourActive, validSteps, currentStepIndex, completeTour]);

  // Recalculate on step change or window resize
  useEffect(() => {
    const timer = setTimeout(updatePosition, 100);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [updatePosition]);

  if (!isTourActive || validSteps.length === 0) return null;

  const currentStep = validSteps[currentStepIndex];
  if (!currentStep) return null;

  const isLastStep = currentStepIndex === validSteps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      completeTour();
    } else {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[999990] pointer-events-none transition-all duration-300">
      {/* Target Element Spotlight with Crystal-Clear Cutout */}
      {targetRect ? (
        <div
          className="fixed transition-all duration-300 pointer-events-none rounded-2xl ring-4 ring-blue-500 shadow-[0_0_0_9999px_rgba(2,6,23,0.75)] z-[999991]"
          style={{
            top: targetRect.top - 6,
            left: targetRect.left - 6,
            width: targetRect.width + 12,
            height: targetRect.height + 12,
          }}
        >
          {/* Subtle animated inner glow */}
          <div className="absolute inset-0 rounded-2xl ring-2 ring-blue-400/60 animate-pulse pointer-events-none" />
        </div>
      ) : (
        <div className="fixed inset-0 bg-slate-950/75 z-[999991] pointer-events-auto" />
      )}

      {/* Interactive Tooltip Card */}
      <div
        ref={tooltipRef}
        className="fixed z-[999999] pointer-events-auto bg-slate-900 border border-blue-500/30 text-white rounded-2xl p-6 shadow-2xl w-[360px] animate-fade-in transition-all duration-300"
        style={{
          top: tooltipPos.top,
          left: tooltipPos.left,
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Interactive Guide
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
              Step {currentStepIndex + 1} of {validSteps.length}
            </span>
            <button
              onClick={closeTour}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              aria-label="Close tour"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <h3 className="text-base font-bold text-white mb-2 leading-tight">
          {currentStep.title}
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed mb-5">
          {currentStep.content}
        </p>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-5">
          <div
            className="bg-gradient-to-r from-blue-600 to-blue-400 h-full transition-all duration-300"
            style={{
              width: `${((currentStepIndex + 1) / validSteps.length) * 100}%`
            }}
          />
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-800">
          <button
            onClick={completeTour}
            className="text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {currentStepIndex > 0 && (
              <button
                onClick={handlePrev}
                className="flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}

            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 text-xs font-semibold text-white px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 shadow-sm transition-all duration-200"
            >
              {isLastStep ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Finish Tour
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
