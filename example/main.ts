import { evaluateDocuments } from 'document-checklist-engine';

const result = evaluateDocuments({
  requirements: [
    { id: 'identity', accept: ['license', 'passport'] },
    { id: 'address', accept: ['license', 'bill'] },
    { id: 'permission', accept: ['consent'], when: { minor: true } },
  ],
  submitted: ['license'],
  facts: { minor: false },
  reuse: false,
});
const choices = result.alternatives.map(plan => plan.missing.join(' + '));
console.log(result.status === 'missing' ? choices.join(' / ') : result.status);
