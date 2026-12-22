// Global "quick actions": any page (dashboard, navbar, profiles) can open the
// shared forms without duplicating modal code.
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import StudentForm from '../components/students/StudentForm';
import FeeCollectionForm from '../components/fees/FeeCollectionForm';
import ReceiptModal from '../components/fees/ReceiptModal';
import BatchForm from '../components/batches/BatchForm';
import InstructorForm from '../components/instructors/InstructorForm';
import SalaryForm from '../components/instructors/SalaryForm';
import ExpenseForm from '../components/expenses/ExpenseForm';

const ActionsContext = createContext(null);

export function ActionsProvider({ children }) {
  const [modal, setModal] = useState(null); // { type, props }
  const [receipt, setReceipt] = useState(null);
  const close = useCallback(() => setModal(null), []);

  const api = useMemo(
    () => ({
      openStudentForm: (student = null, onSaved) => setModal({ type: 'student', props: { student, onSaved } }),
      openFeeForm: (opts = {}) => setModal({ type: 'fee', props: opts }),
      openBatchForm: (batch = null) => setModal({ type: 'batch', props: { batch } }),
      openInstructorForm: (instructor = null) => setModal({ type: 'instructor', props: { instructor } }),
      openSalaryForm: (instructor) => setModal({ type: 'salary', props: { instructor } }),
      openExpenseForm: (expense = null) => setModal({ type: 'expense', props: { expense } }),
      openReceipt: (payment) => setReceipt(payment),
    }),
    [],
  );

  const is = (t) => modal?.type === t;

  return (
    <ActionsContext.Provider value={api}>
      {children}
      <StudentForm open={is('student')} onClose={close} student={is('student') ? modal.props.student : null} onSaved={is('student') ? modal.props.onSaved : undefined} />
      <FeeCollectionForm
        open={is('fee')}
        onClose={close}
        initialStudentId={is('fee') ? modal.props.studentId : undefined}
        initialPeriod={is('fee') ? modal.props.period : undefined}
        onSaved={(payment) => setReceipt(payment)}
      />
      <BatchForm open={is('batch')} onClose={close} batch={is('batch') ? modal.props.batch : null} />
      <InstructorForm open={is('instructor')} onClose={close} instructor={is('instructor') ? modal.props.instructor : null} />
      <SalaryForm open={is('salary')} onClose={close} instructor={is('salary') ? modal.props.instructor : null} />
      <ExpenseForm open={is('expense')} onClose={close} expense={is('expense') ? modal.props.expense : null} />
      <ReceiptModal open={Boolean(receipt)} onClose={() => setReceipt(null)} payment={receipt} />
    </ActionsContext.Provider>
  );
}

export function useActions() {
  const ctx = useContext(ActionsContext);
  if (!ctx) throw new Error('useActions must be used inside <ActionsProvider>');
  return ctx;
}
