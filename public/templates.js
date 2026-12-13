// SITREP Studio — report templates (shared by the browser and the Worker).
// Based on the organisation's Incident Report Knowledge Base v1.0.
// Section types: 'field' (one line), 'list' (bullets), 'timeline' (time — event).

export const TEMPLATES = {
  ir_initial: {
    label: 'IR — Initial',
    prefix: 'SITREP',
    titleEmoji: '🚨',
    guide: 'Initial SITREP: first notification. Focus on what is happening, who is affected, and response actions underway. Status is usually WIP, Investigating, Resolution in Progress, Monitoring or Contained. Brief Summary MUST contain, in this order: (1) what is happening, (2) who is affected — describe the affected group (e.g. "Public users of the e-Service portal"); give a count ONLY if the notes state a number of users/people, (3) if the notes mention a suspected cause, a bullet starting "Preliminary: ..." ending "(not confirmed)", (4) response actions underway, including options being considered such as rollback.',
    sections: [
      { key: 'dateReported', label: 'Date Reported', type: 'field', emoji: '📅' },
      { key: 'timeReported', label: 'Time Reported', type: 'field', emoji: '🕒' },
      { key: 'currentStatus', label: 'Current Status', type: 'field', emoji: '🔄' },
      { key: 'incidentOwner', label: 'Incident Owner', type: 'field', emoji: '👤' },
      { key: 'severity', label: 'Severity', type: 'field', emoji: '🚦' },
      { key: 'impactAssessment', label: 'Impact Assessment', type: 'list', emoji: '💥', hint: 'business impact on users, services, operations, customers (max 4)' },
      { key: 'briefSummary', label: 'Brief Summary', type: 'list', emoji: '📝', hint: 'what is happening; who is affected (no user count unless the notes state one); response actions underway (2-4 bullets)' },
      { key: 'timeline', label: 'Timeline', type: 'timeline', emoji: '🕑' },
      { key: 'nextCheckPoint', label: 'Next Check Point', type: 'field', emoji: '⏭️' },
      { key: 'teams', label: 'Teams Working On It', type: 'list', emoji: '👥', hint: 'list EVERY team, function or vendor named in the notes as doing the work (e.g. Infra Team, Application Team, Vendor); never leave empty if any are named' }
    ]
  },
  ir_interim: {
    label: 'IR — Progress (Interim)',
    prefix: 'SITREP',
    titleEmoji: '🚨',
    guide: 'Interim SITREP: progress update. Show updated status and impact, latest findings, actions completed and actions still pending. Use "Preliminary Findings" language; never present a root cause as confirmed unless the input says it is confirmed.',
    sections: [
      { key: 'dateReported', label: 'Date Reported', type: 'field', emoji: '📅' },
      { key: 'timeReported', label: 'Time Reported', type: 'field', emoji: '🕒' },
      { key: 'currentStatus', label: 'Current Status', type: 'field', emoji: '🔄' },
      { key: 'impactAssessment', label: 'Impact Assessment', type: 'list', emoji: '💥', hint: 'updated business impact (max 4)' },
      { key: 'findings', label: 'Findings', type: 'list', emoji: '🔍', hint: 'latest findings and investigation updates (max 4)' },
      { key: 'timeline', label: 'Timeline', type: 'timeline', emoji: '🕑' },
      { key: 'actionsTaken', label: 'Actions Taken', type: 'list', emoji: '✅', hint: 'completed actions' },
      { key: 'remainingActions', label: 'Remaining Actions', type: 'list', emoji: '⏳', hint: 'pending actions' },
      { key: 'nextCheckPoint', label: 'Next Check Point', type: 'field', emoji: '⏭️' },
      { key: 'teams', label: 'Teams Working On It', type: 'list', emoji: '👥', hint: 'list EVERY team, function or vendor named in the notes as doing the work (e.g. Infra Team, Application Team, Vendor); never leave empty if any are named' }
    ]
  },
  ir_resolution: {
    label: 'IR — Complete (Resolution)',
    prefix: 'SITREP',
    titleSuffix: ' - Resolved',
    titleEmoji: '✅',
    guide: 'Resolution SITREP: incident resolved. Current Status must read "Resolved as at <time>". Give final assessed impact, a summary of the incident and of restoration, a factual chronological timeline, confirmed findings and corrective measures. Put a Root Cause ONLY if the input states it is confirmed; otherwise leave rootCause empty and use Preliminary Findings.',
    sections: [
      { key: 'dateReported', label: 'Date Reported', type: 'field', emoji: '📅' },
      { key: 'timeReported', label: 'Time Reported', type: 'field', emoji: '🕒' },
      { key: 'currentStatus', label: 'Current Status', type: 'field', emoji: '🟢' },
      { key: 'incidentOwner', label: 'Incident Owner', type: 'field', emoji: '👤' },
      { key: 'severity', label: 'Severity', type: 'field', emoji: '🚦' },
      { key: 'impactAssessment', label: 'Impact Assessment', type: 'list', emoji: '💥', hint: 'final assessed impact' },
      { key: 'briefSummary', label: 'Brief Summary', type: 'list', emoji: '📝', hint: 'summary of incident; summary of restoration' },
      { key: 'timeline', label: 'Timeline', type: 'timeline', emoji: '🕑' },
      { key: 'preliminaryFindings', label: 'Preliminary Findings', type: 'list', emoji: '🔍', hint: 'confirmed findings so far' },
      { key: 'rootCause', label: 'Root Cause', type: 'field', emoji: '🎯', optional: true },
      { key: 'correctiveMeasures', label: 'Corrective Measures', type: 'list', emoji: '🛠️', hint: 'actions taken to restore service' },
      { key: 'teams', label: 'Teams Working On It', type: 'list', emoji: '👥', hint: 'list EVERY team, function or vendor named in the notes as doing the work (e.g. Infra Team, Application Team, Vendor); never leave empty if any are named' }
    ]
  },
  headsup: {
    label: 'Heads-Up',
    prefix: 'HEADS-UP',
    titleEmoji: '📢',
    guide: 'Heads-Up: early awareness notice to management about something that may develop or may affect services/operations (e.g. planned change risk, vendor advisory, threat advisory, emerging issue). It is NOT yet a confirmed incident. Keep a calm, factual tone. Status is typically "For Awareness", "Monitoring" or "Assessing".',
    sections: [
      { key: 'dateReported', label: 'Date Reported', type: 'field', emoji: '📅' },
      { key: 'timeReported', label: 'Time Reported', type: 'field', emoji: '🕒' },
      { key: 'currentStatus', label: 'Current Status', type: 'field', emoji: '🔄' },
      { key: 'whatIsHappening', label: 'What Is Happening', type: 'list', emoji: '📝', hint: '2-3 bullets' },
      { key: 'potentialImpact', label: 'Potential Impact', type: 'list', emoji: '⚠️', hint: 'possible business impact if it develops' },
      { key: 'whoMayBeAffected', label: 'Who May Be Affected', type: 'list', emoji: '👥', hint: 'users, services, departments' },
      { key: 'actionsInPlace', label: 'Actions In Place / Recommended', type: 'list', emoji: '🛡️', hint: 'what is being done or recommended' },
      { key: 'nextCheckPoint', label: 'Next Update', type: 'field', emoji: '⏭️' },
      { key: 'incidentOwner', label: 'Point of Contact', type: 'field', emoji: '👤' }
    ]
  },
  policy: {
    label: 'Policy Breach',
    prefix: 'POLICY BREACH',
    titleEmoji: '🛡️',
    guide: 'Usage policy breach case, classified as Human (staff behaviour), Process (procedure not followed or gap) or Technology (system/control misconfigured or misused). Do NOT name or blame individuals: refer to "a user", "a staff member", "a vendor account". Focus on what policy area was breached, the risk, what was done, and follow-up.',
    sections: [
      { key: 'dateReported', label: 'Date Reported', type: 'field', emoji: '📅' },
      { key: 'timeReported', label: 'Time Reported', type: 'field', emoji: '🕒' },
      { key: 'breachCategory', label: 'Breach Category', type: 'field', emoji: '🏷️' },
      { key: 'policyArea', label: 'Policy Area', type: 'field', emoji: '📘', hint: 'e.g. Acceptable Use, Data Protection, Access Management' },
      { key: 'severity', label: 'Severity', type: 'field', emoji: '🚦' },
      { key: 'currentStatus', label: 'Current Status', type: 'field', emoji: '🔄' },
      { key: 'briefSummary', label: 'Brief Summary', type: 'list', emoji: '📝', hint: 'what happened, in neutral terms' },
      { key: 'riskImpact', label: 'Risk & Impact', type: 'list', emoji: '⚠️', hint: 'data/security/compliance/reputational risk' },
      { key: 'findings', label: 'Findings', type: 'list', emoji: '🔍' },
      { key: 'actionsTaken', label: 'Actions Taken', type: 'list', emoji: '✅' },
      { key: 'followUp', label: 'Follow-Up Actions', type: 'list', emoji: '📌', hint: 'e.g. counselling, process review, control fix, awareness' },
      { key: 'incidentOwner', label: 'Case Owner', type: 'field', emoji: '👤' }
    ]
  }
};

export const EXEC_FIELDS = [
  { key: 'severity', label: 'Severity' },
  { key: 'customerImpact', label: 'Customer Impact' },
  { key: 'operationalImpact', label: 'Operational Impact' },
  { key: 'status', label: 'Current Status' },
  { key: 'executiveAttention', label: 'Executive Attention Required' },
  { key: 'businessService', label: 'Business Service' },
  { key: 'usersImpacted', label: 'Estimated Users Impacted' },
  { key: 'businessImpact', label: 'Business Impact' },
  { key: 'currentRisk', label: 'Current Risk' }
];

export function templateKey(type, stage) {
  if (type === 'ir') return { initial: 'ir_initial', interim: 'ir_interim', resolution: 'ir_resolution' }[stage] || 'ir_initial';
  return type === 'headsup' ? 'headsup' : 'policy';
}
