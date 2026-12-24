import { evaluateDocuments } from 'document-checklist-engine';

const result = evaluateDocuments({
  requirements: [
    { id: 'identity', accept: ['license', 'passport'] },
    { id: 'address', accept: ['license', 'bill'] },
    { id: 'permission', accept: ['consent'], when: { minor: true } }
  ],
  submitted: ['license'],
  facts: { minor: false }
});
console.log(result.status, result.alternatives.map(plan => plan.missing));
// missing [ ['bill'], ['passport'] ]
