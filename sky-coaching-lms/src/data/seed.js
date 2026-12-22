// Realistic demo data for Sky Coaching Center.
// Dates are generated relative to "today" so the demo always looks current.
import { addDays, addMonths, monthKey, monthLabel, startOfMonth, todayISO } from '../utils/date';
import { getPeriod, netMonthlyFee, MONTHLY_FEE, PAYMENT_MODES } from '../utils/fees';

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Instructor Salary',
  'Rent',
  'Electricity',
  'Gas',
  'Internet',
  'Stationery',
  'Furniture',
  'Marketing / Advertising',
  'Maintenance',
  'Other',
];

export const DEFAULT_SETTINGS = {
  center: {
    name: 'Sky Coaching Center',
    tagline: 'Excellence in Education',
    address: 'Plot 14-C, Block 13-D, Gulshan-e-Iqbal, Karachi',
    phone: '021-34987654',
    mobile: '0300-1234567',
    email: 'info@skycoaching.pk',
    website: 'www.skycoaching.pk',
  },
  classes: ['9th', '10th', '1st Year', '2nd Year', 'O-Level', 'A-Level'],
  subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science', 'Urdu'],
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
  rooms: ['Room 1', 'Room 2', 'Room 3', 'Science Lab', 'Seminar Hall'],
  // Per-subject monthly fee for each class (PKR)
  feeStructure: { '9th': 5000, '10th': 5500, '1st Year': 7000, '2nd Year': 7500, 'O-Level': 14000, 'A-Level': 16000 },
  defaultSubjectFee: 5000,
  defaultAdmissionFee: 2000,
  dueMode: 'anniversary', // 'anniversary' = admission date + 1 month; 'fixed' = fixed day each month
  dueDay: 10,
  graceDays: 0,
  reminderDays: 5,
  receiptPrefix: 'RCP',
  studentPrefix: 'SCC',
  notifications: { overdue: true, upcoming: true, contracts: true, batches: true, toasts: true },
  admin: {
    name: 'Admin',
    role: 'Administrator',
    email: 'admin@skycoaching.pk',
    phone: '0321-4567890',
    password: 'admin123',
    avatar: null,
  },
};

export const DEMO_CREDENTIALS = { email: 'admin@skycoaching.pk', password: 'admin123' };

function buildInstructors(today) {
  const contract = (startMonthsAgo, endInDays) => {
    const start = addMonths(today, -startMonthsAgo);
    const end = addDays(today, endInDays);
    return { contractStart: start, contractEnd: end, contractSignDate: addDays(start, -6), contractRenewalDate: endInDays > 30 ? addDays(end, -30) : end };
  };
  return [
    {
      id: 'ins_1', name: 'Muhammad Imran Qureshi', subjects: ['Mathematics'], phone: '0300-5551234', email: 'imran.qureshi@skycoaching.pk',
      experience: '12 years', qualification: 'M.Sc. Mathematics (University of Karachi)', salary: 22000, salaryType: 'Fixed Monthly',
      ...contract(14, 300), status: 'Active', joinedOn: addMonths(today, -14),
    },
    {
      id: 'ins_2', name: 'Ayesha Siddiqui', subjects: ['Physics'], phone: '0333-2147788', email: 'ayesha.siddiqui@skycoaching.pk',
      experience: '8 years', qualification: 'M.Phil. Physics (NED University)', salary: 17000, salaryType: 'Fixed Monthly',
      ...contract(10, 190), status: 'Active', joinedOn: addMonths(today, -10),
    },
    {
      id: 'ins_3', name: 'Bilal Ahmed Khan', subjects: ['Chemistry', 'Physics'], phone: '0345-8890012', email: 'bilal.khan@skycoaching.pk',
      experience: '6 years', qualification: 'M.Sc. Chemistry (Federal Urdu University)', salary: 600, salaryType: 'Per Class',
      ...contract(9, 75), status: 'Active', joinedOn: addMonths(today, -9),
    },
    {
      id: 'ins_4', name: 'Dr. Sana Malik', subjects: ['Biology'], phone: '0312-4455667', email: 'sana.malik@skycoaching.pk',
      experience: '10 years', qualification: 'Ph.D. Zoology (University of Karachi)', salary: 40, salaryType: 'Percentage',
      ...contract(11, 130), status: 'Active', joinedOn: addMonths(today, -11),
    },
    {
      id: 'ins_5', name: 'Usman Tariq', subjects: ['English', 'Urdu'], phone: '0301-7788990', email: 'usman.tariq@skycoaching.pk',
      experience: '5 years', qualification: 'M.A. English Literature (IBA Karachi)', salary: 12000, salaryType: 'Fixed Monthly',
      ...contract(12, 9), status: 'Active', joinedOn: addMonths(today, -12),
    },
  ];
}

const BATCHES = [
  { id: 'bat_1', code: 'MATH-9-A', name: 'Morning-A', className: '9th', subject: 'Mathematics', days: ['Mon', 'Wed', 'Fri'], startTime: '15:00', endTime: '16:00', instructorId: 'ins_1', room: 'Room 1', capacity: 15 },
  { id: 'bat_2', code: 'PHY-9-A', name: 'Afternoon-A', className: '9th', subject: 'Physics', days: ['Mon', 'Wed', 'Fri'], startTime: '16:00', endTime: '17:00', instructorId: 'ins_2', room: 'Science Lab', capacity: 15 },
  { id: 'bat_3', code: 'MATH-10-A', name: 'Afternoon-B', className: '10th', subject: 'Mathematics', days: ['Tue', 'Thu', 'Sat'], startTime: '15:00', endTime: '16:00', instructorId: 'ins_1', room: 'Room 1', capacity: 20 },
  { id: 'bat_4', code: 'CHEM-10-A', name: 'Evening-A', className: '10th', subject: 'Chemistry', days: ['Tue', 'Thu', 'Sat'], startTime: '16:00', endTime: '17:00', instructorId: 'ins_3', room: 'Science Lab', capacity: 5 },
  { id: 'bat_5', code: 'PHY-FSC1-A', name: 'Evening-B', className: '1st Year', subject: 'Physics', days: ['Mon', 'Wed', 'Fri'], startTime: '17:00', endTime: '18:30', instructorId: 'ins_2', room: 'Room 2', capacity: 18 },
  { id: 'bat_6', code: 'BIO-FSC1-A', name: 'Evening-C', className: '1st Year', subject: 'Biology', days: ['Tue', 'Thu'], startTime: '17:00', endTime: '18:30', instructorId: 'ins_4', room: 'Science Lab', capacity: 15 },
  { id: 'bat_7', code: 'MATH-FSC2-A', name: 'Night-A', className: '2nd Year', subject: 'Mathematics', days: ['Mon', 'Wed', 'Fri'], startTime: '18:30', endTime: '20:00', instructorId: 'ins_1', room: 'Room 3', capacity: 10 },
  { id: 'bat_8', code: 'ENG-OL-A', name: 'Weekend-A', className: 'O-Level', subject: 'English', days: ['Sat', 'Sun'], startTime: '11:00', endTime: '12:30', instructorId: 'ins_5', room: 'Seminar Hall', capacity: 3 },
];

// m = months since admission, d = day offset (positive d => a fee is due in d days)
const STUDENT_ROWS = [
  ['Ali Hassan', 'Hassan Mahmood', '9th', ['bat_1', 'bat_2'], 'Male', 'The City School, Gulshan', 8, -12],
  ['Fatima Noor', 'Noor Muhammad', '9th', ['bat_1', 'bat_2'], 'Female', 'Beaconhouse School System', 8, -5, { discountType: 'percent', discountValue: 10, discountReason: 'Sibling discount' }],
  ['Hamza Iqbal', 'Muhammad Iqbal', '9th', ['bat_1'], 'Male', 'Govt. Boys Secondary School', 7, -15],
  ['Zainab Akhtar', 'Akhtar Hussain', '9th', ['bat_1', 'bat_2'], 'Female', 'Karachi Grammar School', 7, 2],
  ['Abdullah Shah', 'Syed Kamran Shah', '9th', ['bat_1'], 'Male', 'Habib Public School', 6, -20, { status: 'Inactive' }],
  ['Ayesha Khan', 'Imtiaz Khan', '10th', ['bat_3', 'bat_4'], 'Female', 'Bahria Model School', 6, -3],
  ['Muhammad Ahmed', 'Rashid Ahmed', '10th', ['bat_3', 'bat_4'], 'Male', 'The Educators, Johar', 6, 4],
  ['Hira Baig', 'Javed Baig', '10th', ['bat_3'], 'Female', 'Happy Home School', 5, -18],
  ['Saad Mehmood', 'Tariq Mehmood', '10th', ['bat_3', 'bat_4'], 'Male', 'Foundation Public School', 5, -8],
  ['Maryam Javed', 'Javed Iqbal', '10th', ['bat_4'], 'Female', 'Lyceum School', 5, 1],
  ['Usama Farooq', 'Umar Farooq', '1st Year', ['bat_5', 'bat_6'], 'Male', 'Adamjee Govt. Science College', 4, 3],
  ['Areeba Sheikh', 'Kashif Sheikh', '1st Year', ['bat_5', 'bat_6'], 'Female', 'St. Joseph’s College', 4, -10, { discountType: 'fixed', discountValue: 500, discountReason: 'Merit scholarship (A+ in Matric)' }],
  ['Hassan Raza', 'Ali Raza', '1st Year', ['bat_5'], 'Male', 'D.J. Science College', 3, -6],
  ['Mahnoor Aslam', 'Muhammad Aslam', '1st Year', ['bat_6'], 'Female', 'Govt. College for Women', 3, -14],
  ['Talha Nadeem', 'Nadeem Akram', '1st Year', ['bat_5', 'bat_6'], 'Male', 'PECHS Govt. College', 2, -2],
  ['Ammar Yasir', 'Yasir Hameed', '2nd Year', ['bat_7'], 'Male', 'Aga Khan Higher Secondary School', 2, -9],
  ['Iqra Sultan', 'Sultan Ahmed', '2nd Year', ['bat_7'], 'Female', 'Commecs College', 4, -25, { status: 'Left' }],
  ['Eman Fatima', 'Zahid Hussain', 'O-Level', ['bat_8'], 'Female', 'Karachi Grammar School', 0, -20],
  ['Rayyan Malik', 'Faisal Malik', 'O-Level', ['bat_8'], 'Male', 'The City School, PECHS', 0, -12],
  ['Hiba Zubair', 'Zubair Ansari', 'O-Level', ['bat_8'], 'Female', 'Beaconhouse, Defence', 0, -3],
];

const AREAS = ['Gulshan-e-Iqbal Block 13', 'Gulistan-e-Johar Block 7', 'PECHS Block 2', 'North Nazimabad Block H', 'DHA Phase 5', 'Bahadurabad', 'Nazimabad No. 3', 'Federal B Area Block 16', 'Clifton Block 8', 'Malir Cantt'];
const DOB_YEAR = { '9th': 2011, '10th': 2010, '1st Year': 2009, '2nd Year': 2008, 'O-Level': 2010, 'A-Level': 2008 };

function buildStudents(today, settings) {
  return STUDENT_ROWS.map((row, i) => {
    const [name, father, className, batchIds, gender, school, m, d, extra = {}] = row;
    const subjects = batchIds.map((id) => BATCHES.find((b) => b.id === id).subject);
    const admissionDate = addDays(addMonths(today, -m), d);
    const monthlyFee = (settings.feeStructure[className] || settings.defaultSubjectFee) * subjects.length;
    const status = extra.status || 'Active';
    return {
      id: `stu_${i + 1}`,
      regNo: `SCC-${admissionDate.slice(0, 4)}-${String(i + 1).padStart(4, '0')}`,
      name,
      fatherName: father,
      className,
      subjects,
      school,
      mobile: `030${i % 10}-${String(4512300 + i * 7919).slice(-7)}`,
      whatsapp: `030${i % 10}-${String(4512300 + i * 7919).slice(-7)}`,
      sameAsMobile: true,
      parentMobile: `032${(i + 3) % 10}-${String(8800100 + i * 3571).slice(-7)}`,
      address: `House ${12 + i * 7}, ${AREAS[i % AREAS.length]}, Karachi`,
      gender,
      dob: `${DOB_YEAR[className]}-${String((i % 12) + 1).padStart(2, '0')}-${String(((i * 3) % 27) + 1).padStart(2, '0')}`,
      photo: null,
      batchIds,
      admissionDate,
      monthlyFee,
      admissionFee: className === 'O-Level' ? 5000 : settings.defaultAdmissionFee,
      discountType: extra.discountType || 'none',
      discountValue: extra.discountValue || 0,
      discountReason: extra.discountReason || '',
      status,
      statusChangedAt: status === 'Active' ? null : addDays(today, status === 'Left' ? -30 : -40),
      createdAt: `${admissionDate}T10:00:00.000Z`,
    };
  });
}

// Students whose recent fees are intentionally left unpaid / partial for the demo
const OVERDUE_RULES = {
  stu_3: { unpaidLast: 1 },
  stu_8: { unpaidLast: 2 },
  stu_14: { partialLast: 0.5 },
  stu_18: { unpaidLast: 1 },
  stu_19: { unpaidLast: 1 },
};
const ADMISSION_FEE_PENDING = ['stu_8', 'stu_19'];

function buildPayments(students, settings, today) {
  const payments = [];
  students.forEach((s, idx) => {
    const fee = netMonthlyFee(s);
    if (!ADMISSION_FEE_PENDING.includes(s.id)) {
      payments.push({ studentId: s.id, type: 'Admission Fee', period: null, amountDue: s.admissionFee, amountPaid: s.admissionFee, date: s.admissionDate, mode: 'Cash', remarks: 'One-time admission fee' });
    }
    // all periods whose due date has arrived
    const horizon = s.status === 'Active' ? today : s.statusChangedAt;
    const periods = [];
    for (let k = 0; k < 60; k += 1) {
      const p = getPeriod(s, k, settings);
      if (s.status === 'Active' ? p.dueDate > horizon : p.start > horizon) break;
      periods.push(p);
    }
    const rule = OVERDUE_RULES[s.id] || {};
    periods.forEach((p, i) => {
      const fromEnd = periods.length - i; // 1 = most recent
      if (rule.unpaidLast && fromEnd <= rule.unpaidLast) return;
      let amount = fee;
      let remarks = '';
      if (rule.partialLast && fromEnd === 1) {
        amount = Math.round(fee * rule.partialLast);
        remarks = 'Partial payment — balance next week';
      }
      const lateBy = (idx + i) % 4;
      let date = addDays(p.dueDate, lateBy);
      if (date > today) date = today;
      if (lateBy === 3 && !remarks) remarks = 'Late payment';
      const remaining = fee - amount;
      payments.push({
        studentId: s.id,
        type: MONTHLY_FEE,
        period: p.key,
        amountDue: fee,
        amountPaid: amount,
        date,
        mode: PAYMENT_MODES[(idx + i) % PAYMENT_MODES.length],
        remarks,
        nextDueDate: remaining > 0 ? p.dueDate : getPeriod(s, p.k + 1, settings).dueDate,
      });
    });
  });

  // Usama Farooq paid half of the upcoming month in advance (partially paid, not yet overdue)
  const usama = students.find((s) => s.id === 'stu_11');
  const k = 4;
  const p = getPeriod(usama, k, settings);
  payments.push({ studentId: usama.id, type: MONTHLY_FEE, period: p.key, amountDue: netMonthlyFee(usama), amountPaid: Math.round(netMonthlyFee(usama) / 2), date: addDays(today, -1), mode: 'JazzCash', remarks: 'Advance part payment', nextDueDate: p.dueDate });

  payments.sort((a, b) => a.date.localeCompare(b.date));
  return payments.map((pay, i) => ({
    ...pay,
    id: `pay_${i + 1}`,
    receiptNo: `RCP-${pay.date.slice(0, 4)}-${String(i + 1).padStart(5, '0')}`,
    createdAt: `${pay.date}T12:00:00.000Z`,
    receivedBy: 'Admin',
  }));
}

function buildExpenses(instructors, students, today) {
  const rows = [];
  const add = (category, description, amount, date, mode = 'Cash', extra = {}) => {
    if (date > today) return;
    rows.push({ category, description, amount, date, mode, attachment: null, addedBy: 'Admin', ...extra });
  };
  for (let i = 0; i < 7; i += 1) {
    const monthStart = addMonths(startOfMonth(today), -i);
    const day = (n) => addDays(monthStart, n - 1);
    add('Rent', `Monthly building rent — ${monthLabel(monthKey(monthStart), true)}`, 22000, day(2), 'Bank');
    add('Electricity', 'K-Electric bill', 8500 + ((i * 1370) % 4200), day(12), 'Online');
    add('Gas', 'SSGC gas bill', 1100 + ((i * 230) % 400), day(14), 'Online');
    add('Internet', 'StormFiber 50 Mbps — monthly', 2500, day(6), 'Online');
    add('Stationery', i % 2 ? 'Whiteboard markers, registers & printing' : 'Test papers photocopy (monthly tests)', 1800 + ((i * 610) % 2200), day(18), 'Cash');
    if (i % 3 === 1) add('Marketing / Advertising', i === 1 ? 'Facebook & Instagram ads — admissions campaign' : 'Banner & pamphlet printing', 6500, day(8), 'Online');
    if (i % 2 === 1) add('Maintenance', i === 1 ? 'AC servicing (3 units)' : 'Electrician — wiring & fans', 3500 + i * 300, day(20), 'Cash');

    // Salaries for the previous month, paid on the 3rd
    const salaryMonth = monthKey(addMonths(monthStart, -1));
    instructors.forEach((ins) => {
      if (addMonths(monthStart, -1) < startOfMonth(ins.joinedOn)) return;
      let amount = ins.salary;
      let note = '';
      if (ins.salaryType === 'Per Class') {
        const classes = 22 + ((i * 3) % 6);
        amount = ins.salary * classes;
        note = ` · ${classes} classes`;
      }
      if (ins.salaryType === 'Percentage') {
        const pool = students.filter((s) => s.status === 'Active' && s.batchIds.includes('bat_6')).length * 7000;
        amount = Math.round((pool * ins.salary) / 100);
        note = ` · ${ins.salary}% of batch fee`;
      }
      add('Instructor Salary', `Salary — ${ins.name} (${monthLabel(salaryMonth)})${note}`, amount, day(3), 'Bank', { instructorId: ins.id, salaryMonth });
    });
  }
  add('Furniture', '10 student chairs & 1 study table', 28000, addDays(addMonths(startOfMonth(today), -4), 15), 'Bank');
  add('Other', 'Refreshments — parent-teacher meeting', 4200, addDays(addMonths(startOfMonth(today), -2), 24), 'Cash');

  rows.sort((a, b) => a.date.localeCompare(b.date));
  return rows.map((e, i) => ({ ...e, id: `exp_${i + 1}`, createdAt: `${e.date}T09:00:00.000Z` }));
}

export function createSeedData() {
  const today = todayISO();
  const settings = structuredClone(DEFAULT_SETTINGS);
  const instructors = buildInstructors(today);
  const students = buildStudents(today, settings);
  const payments = buildPayments(students, settings, today);
  const expenses = buildExpenses(instructors, students, today);
  const now = new Date().toISOString();
  const activity = [
    { id: 'act_seed_1', action: 'System', entity: 'system', entityId: null, message: 'Demo data loaded for Sky Coaching Center', by: 'System', at: now },
  ];
  return {
    version: 1,
    settings,
    students,
    batches: structuredClone(BATCHES).map((b) => ({ ...b, closed: false, createdAt: now })),
    instructors,
    payments,
    expenses,
    activity,
    counters: { student: students.length, receipt: payments.length },
    readNotifications: [],
  };
}
