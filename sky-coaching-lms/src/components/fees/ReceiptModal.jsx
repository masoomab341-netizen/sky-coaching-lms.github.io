import { useRef } from 'react';
import { Printer, ReceiptText } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FeeReceipt from './FeeReceipt';
import { useData } from '../../context/DataContext';
import { printElement } from '../../utils/export';

export default function ReceiptModal({ open, onClose, payment }) {
  const { students, batches, settings } = useData();
  const ref = useRef(null);
  if (!payment) return null;
  const student = students.find((s) => s.id === payment.studentId);
  const studentBatches = batches.filter((b) => student?.batchIds?.includes(b.id));
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={ReceiptText}
      title={`Receipt ${payment.receiptNo}`}
      subtitle="Print or save as PDF from the print dialog"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button icon={Printer} onClick={() => printElement(ref.current, payment.receiptNo)}>
            Print receipt
          </Button>
        </>
      }
    >
      <FeeReceipt ref={ref} payment={payment} student={student} batches={studentBatches} center={settings.center} />
    </Modal>
  );
}
