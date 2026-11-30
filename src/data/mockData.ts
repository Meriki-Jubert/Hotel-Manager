import {
  RoomType,
  Room,
  Guest,
  Reservation,
  FolioTransaction,
  MaintenanceTicket,
  PosItem,
  PosOptionGroup,
  StaffUser,
  NightAuditReport,
  HotelConfig,
  Branch
} from '../types/hms';
import { appConfig } from '../config/appConfig';
import {
  createRoomPlaceholderSvg,
  createMenuPlaceholderSvg,
  createAvatarPlaceholderSvg
} from '../utils/placeholders';

export const DEFAULT_HOTEL_CONFIG: HotelConfig = appConfig;

export const DEFAULT_BRANCH: Branch = {
  id: 'branch-1',
  name: appConfig.name || 'Main Branch',
  city: appConfig.city || '',
  address: appConfig.address || '',
  phone: appConfig.phone || '',
  isActive: true
};

export const INITIAL_ROOM_TYPES: RoomType[] = [
  {
    id: 'rt-1',
    name: 'Standard Room (Fan/AC)',
    code: 'STD',
    basePrice: 25000,
    maxCapacity: 2,
    bedType: 'Queen Bed',
    amenities: ['Ceiling Fan', 'Free Wi-Fi', 'En-suite Shower', 'Smart TV', 'Desk'],
    description: 'Comfortable, well-ventilated room ideal for solo travelers and short corporate visits in Buea.',
    image: createRoomPlaceholderSvg('STD', 'Standard Room')
  },
  {
    id: 'rt-2',
    name: 'Deluxe Executive',
    code: 'DLX',
    basePrice: 45000,
    maxCapacity: 2,
    bedType: 'King Bed',
    amenities: ['Inverter AC', 'High-Speed Wi-Fi', 'Mini Refrigerator', 'Balcony', 'Hot Shower', 'Work Desk'],
    description: 'Spacious executive room with private balcony overlooking the lush Mount Cameroon foothills.',
    image: createRoomPlaceholderSvg('DLX', 'Deluxe Executive')
  },
  {
    id: 'rt-3',
    name: 'Mountain View Suite',
    code: 'MVS',
    basePrice: 75000,
    maxCapacity: 3,
    bedType: 'California King',
    amenities: ['Panoramic Mt. Fako View', 'Living Lounge', 'Bathtub & Rain Shower', 'Complimentary Breakfast', 'Espresso Machine', 'Safe'],
    description: 'Premier suite offering scenic mountain vistas, separated living lounge, and complimentary VIP breakfast.',
    image: createRoomPlaceholderSvg('MVS', 'Mountain View Suite')
  },
  {
    id: 'rt-4',
    name: 'Presidential Penthouse',
    code: 'PNT',
    basePrice: 150000,
    maxCapacity: 4,
    bedType: '2x King Beds',
    amenities: ['Top Floor Terrace', 'Dining Suite', 'Jacuzzi', 'Butler Service', 'Kitchenette', 'Private Bar'],
    description: 'Ultimate luxury penthouse on the highest floor with private jacuzzi and full butler concierge service.',
    image: createRoomPlaceholderSvg('PNT', 'Presidential Penthouse')
  }
];

export const INITIAL_ROOMS: Room[] = [
  // Floor 1
  { id: 'rm-101', roomNumber: '101', floor: 1, roomTypeId: 'rt-1', status: 'occupied', currentReservationId: 'res-101', pricePerNight: 25000, lastCleaned: '2026-10-14 09:30' },
  { id: 'rm-102', roomNumber: '102', floor: 1, roomTypeId: 'rt-1', status: 'available', pricePerNight: 25000, lastCleaned: '2026-10-14 11:00' },
  { id: 'rm-103', roomNumber: '103', floor: 1, roomTypeId: 'rt-1', status: 'dirty', assignedHousekeeper: 'Therese Mbi', pricePerNight: 25000, lastCleaned: '2026-10-13 18:00' },
  { id: 'rm-104', roomNumber: '104', floor: 1, roomTypeId: 'rt-1', status: 'occupied', currentReservationId: 'res-104', pricePerNight: 25000, lastCleaned: '2026-10-14 08:45' },
  { id: 'rm-105', roomNumber: '105', floor: 1, roomTypeId: 'rt-1', status: 'maintenance', maintenanceNote: 'AC compressor failure - repair scheduled', pricePerNight: 25000 },
  { id: 'rm-106', roomNumber: '106', floor: 1, roomTypeId: 'rt-1', status: 'reserved', currentReservationId: 'res-106', pricePerNight: 25000, lastCleaned: '2026-10-14 12:15' },
  
  // Floor 2
  { id: 'rm-201', roomNumber: '201', floor: 2, roomTypeId: 'rt-2', status: 'occupied', currentReservationId: 'res-201', pricePerNight: 45000, lastCleaned: '2026-10-14 10:00' },
  { id: 'rm-202', roomNumber: '202', floor: 2, roomTypeId: 'rt-2', status: 'available', pricePerNight: 45000, lastCleaned: '2026-10-14 13:00' },
  { id: 'rm-203', roomNumber: '203', floor: 2, roomTypeId: 'rt-2', status: 'cleaning', assignedHousekeeper: 'Therese Mbi', pricePerNight: 45000, lastCleaned: '2026-10-13 14:00' },
  { id: 'rm-204', roomNumber: '204', floor: 2, roomTypeId: 'rt-2', status: 'occupied', currentReservationId: 'res-204', pricePerNight: 45000, lastCleaned: '2026-10-14 09:15' },
  { id: 'rm-205', roomNumber: '205', floor: 2, roomTypeId: 'rt-2', status: 'available', pricePerNight: 45000, lastCleaned: '2026-10-14 11:30' },
  { id: 'rm-206', roomNumber: '206', floor: 2, roomTypeId: 'rt-2', status: 'dirty', assignedHousekeeper: 'Francisca Ngwa', pricePerNight: 45000, lastCleaned: '2026-10-13 16:30' },

  // Floor 3
  { id: 'rm-301', roomNumber: '301', floor: 3, roomTypeId: 'rt-3', status: 'occupied', currentReservationId: 'res-301', pricePerNight: 75000, lastCleaned: '2026-10-14 10:45' },
  { id: 'rm-302', roomNumber: '302', floor: 3, roomTypeId: 'rt-3', status: 'available', pricePerNight: 75000, lastCleaned: '2026-10-14 12:00' },
  { id: 'rm-303', roomNumber: '303', floor: 3, roomTypeId: 'rt-3', status: 'reserved', currentReservationId: 'res-303', pricePerNight: 75000, lastCleaned: '2026-10-14 11:15' },
  { id: 'rm-304', roomNumber: '304', floor: 3, roomTypeId: 'rt-3', status: 'occupied', currentReservationId: 'res-304', pricePerNight: 75000, lastCleaned: '2026-10-14 08:30' },
  { id: 'rm-305', roomNumber: '305', floor: 3, roomTypeId: 'rt-3', status: 'cleaning', assignedHousekeeper: 'Francisca Ngwa', pricePerNight: 75000, lastCleaned: '2026-10-13 17:00' },

  // Floor 4 (Penthouse / VIP)
  { id: 'rm-401', roomNumber: '401', floor: 4, roomTypeId: 'rt-4', status: 'occupied', currentReservationId: 'res-401', pricePerNight: 150000, lastCleaned: '2026-10-14 09:00' },
  { id: 'rm-402', roomNumber: '402', floor: 4, roomTypeId: 'rt-4', status: 'available', pricePerNight: 150000, lastCleaned: '2026-10-14 14:00' },
];

export const INITIAL_GUESTS: Guest[] = [
  {
    id: 'gst-1',
    fullName: 'Dr. Roland Enow',
    phone: '+237 677 821 904',
    email: 'roland.enow@health-consult.cm',
    idCardNumber: 'LT-10928374-B',
    nationality: 'Cameroonian',
    vipTier: 'VIP',
    notes: 'Prefers top-floor quiet room, morning herbal tea without sugar.',
    vehicleReg: 'LT 892 AB',
    totalVisits: 8,
    totalSpent: 620000,
    createdAt: '2025-04-12'
  },
  {
    id: 'gst-2',
    fullName: 'Sarah Nji Atabong',
    phone: '+237 690 144 883',
    email: 'sarah.nji@techhub.africa',
    idCardNumber: 'SW-89472610-A',
    nationality: 'Cameroonian',
    vipTier: 'Gold',
    notes: 'Attending Silicon Mountain tech conference. Requires invoice addressed to TechHub.',
    totalVisits: 4,
    totalSpent: 285000,
    createdAt: '2025-08-19'
  },
  {
    id: 'gst-3',
    fullName: 'Chief Bate Ayuk',
    phone: '+237 675 332 119',
    email: 'bate.ayuk@plantation-holdings.com',
    idCardNumber: 'SW-33219088-C',
    nationality: 'Cameroonian',
    vipTier: 'VIP',
    notes: 'Diplomatic guest, prefers express private check-out.',
    vehicleReg: 'NW 450 CE',
    totalVisits: 12,
    totalSpent: 1450000,
    createdAt: '2024-11-05'
  },
  {
    id: 'gst-4',
    fullName: 'Marcelle Dupont',
    phone: '+33 6 42 19 88 02',
    email: 'm.dupont@ecotour-france.org',
    idCardNumber: 'FR-PASS-9827361',
    nationality: 'French',
    vipTier: 'Silver',
    notes: 'Eco-tourist hiking Mount Cameroon trail, requested packed breakfast at 5:30 AM.',
    totalVisits: 2,
    totalSpent: 180000,
    createdAt: '2026-01-10'
  },
  {
    id: 'gst-5',
    fullName: 'Kevin Fosso',
    phone: '+237 682 990 123',
    email: 'kevin.fosso@construct-douala.com',
    idCardNumber: 'CE-20984711-K',
    nationality: 'Cameroonian',
    vipTier: 'Standard',
    notes: 'Company engineer in town for telecom mast upgrade.',
    totalVisits: 1,
    totalSpent: 50000,
    createdAt: '2026-10-12'
  }
];

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'res-101',
    bookingCode: 'BK-101-9281',
    roomId: 'rm-101',
    roomNumber: '101',
    guestId: 'gst-5',
    guestName: 'Kevin Fosso',
    guestPhone: '+237 682 990 123',
    checkInDate: '2026-10-13',
    checkOutDate: '2026-10-15',
    adults: 1,
    children: 0,
    nightlyRate: 25000,
    totalNights: 2,
    totalAmount: 50000,
    amountPaid: 25000,
    paymentStatus: 'partial',
    bookingStatus: 'checked_in',
    paymentMethod: 'momo',
    source: 'Walk-In',
    keyReturned: false,
    createdAt: '2026-10-13 14:20',
    checkedInAt: '2026-10-13 14:35',
    checkedInBy: 'Nadine Ashu (Front Desk)'
  },
  {
    id: 'res-104',
    bookingCode: 'BK-104-5412',
    roomId: 'rm-104',
    roomNumber: '104',
    guestId: 'gst-4',
    guestName: 'Marcelle Dupont',
    guestPhone: '+33 6 42 19 88 02',
    checkInDate: '2026-10-12',
    checkOutDate: '2026-10-15',
    adults: 2,
    children: 0,
    nightlyRate: 25000,
    totalNights: 3,
    totalAmount: 75000,
    amountPaid: 75000,
    paymentStatus: 'paid',
    bookingStatus: 'checked_in',
    paymentMethod: 'card',
    source: 'OTA - Booking.com',
    keyReturned: false,
    createdAt: '2026-10-10 11:15',
    checkedInAt: '2026-10-12 15:00',
    checkedInBy: 'Nadine Ashu (Front Desk)'
  },
  {
    id: 'res-106',
    bookingCode: 'BK-106-7782',
    roomId: 'rm-106',
    roomNumber: '106',
    guestId: 'gst-2',
    guestName: 'Sarah Nji Atabong',
    guestPhone: '+237 690 144 883',
    checkInDate: '2026-10-14',
    checkOutDate: '2026-10-17',
    adults: 1,
    children: 0,
    nightlyRate: 25000,
    totalNights: 3,
    totalAmount: 75000,
    amountPaid: 25000,
    paymentStatus: 'partial',
    bookingStatus: 'reserved',
    paymentMethod: 'orange_money',
    source: 'Phone',
    keyReturned: false,
    createdAt: '2026-10-13 09:40'
  },
  {
    id: 'res-201',
    bookingCode: 'BK-201-3829',
    roomId: 'rm-201',
    roomNumber: '201',
    guestId: 'gst-2',
    guestName: 'Sarah Nji Atabong',
    guestPhone: '+237 690 144 883',
    checkInDate: '2026-10-13',
    checkOutDate: '2026-10-16',
    adults: 1,
    children: 0,
    nightlyRate: 45000,
    totalNights: 3,
    totalAmount: 135000,
    amountPaid: 100000,
    paymentStatus: 'partial',
    bookingStatus: 'checked_in',
    paymentMethod: 'momo',
    source: 'Direct Website',
    keyReturned: false,
    createdAt: '2026-10-11 16:30',
    checkedInAt: '2026-10-13 13:10',
    checkedInBy: 'Nadine Ashu (Front Desk)'
  },
  {
    id: 'res-204',
    bookingCode: 'BK-204-6621',
    roomId: 'rm-204',
    roomNumber: '204',
    guestId: 'gst-1',
    guestName: 'Dr. Roland Enow',
    guestPhone: '+237 677 821 904',
    checkInDate: '2026-10-14',
    checkOutDate: '2026-10-16',
    adults: 2,
    children: 0,
    nightlyRate: 45000,
    totalNights: 2,
    totalAmount: 90000,
    amountPaid: 90000,
    paymentStatus: 'paid',
    bookingStatus: 'checked_in',
    paymentMethod: 'cash',
    source: 'Walk-In',
    keyReturned: false,
    createdAt: '2026-10-14 10:15',
    checkedInAt: '2026-10-14 10:20',
    checkedInBy: 'Patrick Mengot (Manager)'
  },
  {
    id: 'res-301',
    bookingCode: 'BK-301-4491',
    roomId: 'rm-301',
    roomNumber: '301',
    guestId: 'gst-3',
    guestName: 'Chief Bate Ayuk',
    guestPhone: '+237 675 332 119',
    checkInDate: '2026-10-12',
    checkOutDate: '2026-10-16',
    adults: 2,
    children: 1,
    nightlyRate: 75000,
    totalNights: 4,
    totalAmount: 300000,
    amountPaid: 300000,
    paymentStatus: 'paid',
    bookingStatus: 'checked_in',
    paymentMethod: 'bank_transfer',
    source: 'Corporate',
    keyReturned: false,
    createdAt: '2026-10-08 10:00',
    checkedInAt: '2026-10-12 16:45',
    checkedInBy: 'Patrick Mengot (Manager)'
  },
  {
    id: 'res-303',
    bookingCode: 'BK-303-9912',
    roomId: 'rm-303',
    roomNumber: '303',
    guestId: 'gst-1',
    guestName: 'Dr. Roland Enow',
    guestPhone: '+237 677 821 904',
    checkInDate: '2026-10-15',
    checkOutDate: '2026-10-18',
    adults: 2,
    children: 0,
    nightlyRate: 75000,
    totalNights: 3,
    totalAmount: 225000,
    amountPaid: 75000,
    paymentStatus: 'partial',
    bookingStatus: 'reserved',
    paymentMethod: 'momo',
    source: 'Phone',
    keyReturned: false,
    createdAt: '2026-10-13 14:00'
  },
  {
    id: 'res-304',
    bookingCode: 'BK-304-1284',
    roomId: 'rm-304',
    roomNumber: '304',
    guestId: 'gst-4',
    guestName: 'Marcelle Dupont',
    guestPhone: '+33 6 42 19 88 02',
    checkInDate: '2026-10-13',
    checkOutDate: '2026-10-15',
    adults: 1,
    children: 0,
    nightlyRate: 75000,
    totalNights: 2,
    totalAmount: 150000,
    amountPaid: 150000,
    paymentStatus: 'paid',
    bookingStatus: 'checked_in',
    paymentMethod: 'card',
    source: 'Direct Website',
    keyReturned: false,
    createdAt: '2026-10-12 08:30',
    checkedInAt: '2026-10-13 15:45',
    checkedInBy: 'Nadine Ashu (Front Desk)'
  },
  {
    id: 'res-401',
    bookingCode: 'BK-401-7719',
    roomId: 'rm-401',
    roomNumber: '401',
    guestId: 'gst-3',
    guestName: 'Chief Bate Ayuk',
    guestPhone: '+237 675 332 119',
    checkInDate: '2026-10-14',
    checkOutDate: '2026-10-17',
    adults: 2,
    children: 0,
    nightlyRate: 150000,
    totalNights: 3,
    totalAmount: 450000,
    amountPaid: 450000,
    paymentStatus: 'paid',
    bookingStatus: 'checked_in',
    paymentMethod: 'cash',
    source: 'Corporate',
    keyReturned: false,
    createdAt: '2026-10-14 08:00',
    checkedInAt: '2026-10-14 09:30',
    checkedInBy: 'Patrick Mengot (Manager)'
  }
];

export const INITIAL_TRANSACTIONS: FolioTransaction[] = [
  // Res 101
  { id: 'tx-1', reservationId: 'res-101', guestId: 'gst-5', roomNumber: '101', category: 'room_charge', description: 'Night 1 Room Charge (Standard)', amount: 25000, type: 'charge', timestamp: '2026-10-13 14:35', recordedBy: 'Nadine Ashu' },
  { id: 'tx-2', reservationId: 'res-101', guestId: 'gst-5', roomNumber: '101', category: 'room_charge', description: 'Night 2 Room Charge (Standard)', amount: 25000, type: 'charge', timestamp: '2026-10-14 03:00', recordedBy: 'Night Audit System' },
  { id: 'tx-3', reservationId: 'res-101', guestId: 'gst-5', roomNumber: '101', category: 'deposit', description: 'Initial Check-in Deposit (MTN MoMo)', amount: 25000, type: 'payment', paymentMethod: 'momo', reference: 'MOMO-7849102', timestamp: '2026-10-13 14:35', recordedBy: 'Nadine Ashu' },
  { id: 'tx-4', reservationId: 'res-101', guestId: 'gst-5', roomNumber: '101', category: 'restaurant', description: 'Room Service: Poisson Braisé + Plantain', amount: 6500, type: 'charge', timestamp: '2026-10-13 20:15', recordedBy: 'Restaurant POS' },
  { id: 'tx-5', reservationId: 'res-101', guestId: 'gst-5', roomNumber: '101', category: 'beverage', description: 'Minibar: 2x Guinness Foreign Extra', amount: 3000, type: 'charge', timestamp: '2026-10-13 21:00', recordedBy: 'Therese Mbi' },

  // Res 201
  { id: 'tx-6', reservationId: 'res-201', guestId: 'gst-2', roomNumber: '201', category: 'room_charge', description: 'Night 1 Room Charge (Deluxe)', amount: 45000, type: 'charge', timestamp: '2026-10-13 13:10', recordedBy: 'Nadine Ashu' },
  { id: 'tx-7', reservationId: 'res-201', guestId: 'gst-2', roomNumber: '201', category: 'room_charge', description: 'Night 2 Room Charge (Deluxe)', amount: 45000, type: 'charge', timestamp: '2026-10-14 03:00', recordedBy: 'Night Audit System' },
  { id: 'tx-8', reservationId: 'res-201', guestId: 'gst-2', roomNumber: '201', category: 'payment', description: 'Advance Payment via MTN MoMo', amount: 100000, type: 'payment', paymentMethod: 'momo', reference: 'MOMO-9912044', timestamp: '2026-10-13 13:10', recordedBy: 'Nadine Ashu' },
  { id: 'tx-9', reservationId: 'res-201', guestId: 'gst-2', roomNumber: '201', category: 'restaurant', description: 'Restaurant Dinner: Ndolé Royal + Rice', amount: 7500, type: 'charge', timestamp: '2026-10-13 19:40', recordedBy: 'Restaurant POS' },
  { id: 'tx-10', reservationId: 'res-201', guestId: 'gst-2', roomNumber: '201', category: 'laundry', description: 'Executive Suit Steam Laundry (2 pieces)', amount: 5000, type: 'charge', timestamp: '2026-10-14 09:30', recordedBy: 'Francisca Ngwa' },

  // Res 301
  { id: 'tx-11', reservationId: 'res-301', guestId: 'gst-3', roomNumber: '301', category: 'room_charge', description: 'Night 1 Mountain Suite Charge', amount: 75000, type: 'charge', timestamp: '2026-10-12 16:45', recordedBy: 'Patrick Mengot' },
  { id: 'tx-12', reservationId: 'res-301', guestId: 'gst-3', roomNumber: '301', category: 'room_charge', description: 'Night 2 Mountain Suite Charge', amount: 75000, type: 'charge', timestamp: '2026-10-13 03:00', recordedBy: 'Night Audit System' },
  { id: 'tx-13', reservationId: 'res-301', guestId: 'gst-3', roomNumber: '301', category: 'payment', description: 'Corporate Bank Transfer (EcoBank CM)', amount: 300000, type: 'payment', paymentMethod: 'bank_transfer', reference: 'ECO-92817290', timestamp: '2026-10-12 16:45', recordedBy: 'Patrick Mengot' },
  { id: 'tx-14', reservationId: 'res-301', guestId: 'gst-3', roomNumber: '301', category: 'restaurant', description: 'VIP Terrace Catering & Cocktails', amount: 32000, type: 'charge', timestamp: '2026-10-13 21:30', recordedBy: 'Restaurant POS' },

  // Res 401
  { id: 'tx-15', reservationId: 'res-401', guestId: 'gst-3', roomNumber: '401', category: 'room_charge', description: 'Night 1 Presidential Penthouse Charge', amount: 150000, type: 'charge', timestamp: '2026-10-14 09:30', recordedBy: 'Patrick Mengot' },
  { id: 'tx-16', reservationId: 'res-401', guestId: 'gst-3', roomNumber: '401', category: 'payment', description: 'Full Stay Cash Settlement (FCFA)', amount: 450000, type: 'payment', paymentMethod: 'cash', reference: 'CASH-REC-1049', timestamp: '2026-10-14 09:30', recordedBy: 'Patrick Mengot' }
];

export const INITIAL_MAINTENANCE_TICKETS: MaintenanceTicket[] = [
  {
    id: 'mt-1',
    ticketNumber: 'MT-2026-0041',
    roomId: 'rm-105',
    roomNumber: '105',
    category: 'Air Conditioning',
    severity: 'High',
    description: 'AC outdoor condenser tripping breaker intermittently. Room blocked until HVAC technician replaces compressor capacitor.',
    blocksRoom: true,
    status: 'In Progress',
    reportedBy: 'Therese Mbi (Housekeeping)',
    assignedTechnician: 'Brice Ngale (HVAC Lead)',
    reportedAt: '2026-10-13 11:20'
  },
  {
    id: 'mt-2',
    ticketNumber: 'MT-2026-0042',
    roomId: 'rm-206',
    roomNumber: '206',
    category: 'Plumbing',
    severity: 'Medium',
    description: 'Bathroom sink faucet has low cold water pressure. Likely mineral deposit in aerator.',
    blocksRoom: false,
    status: 'Reported',
    reportedBy: 'Francisca Ngwa (Housekeeping)',
    reportedAt: '2026-10-14 09:45'
  },
  {
    id: 'mt-3',
    ticketNumber: 'MT-2026-0039',
    roomId: 'rm-302',
    roomNumber: '302',
    category: 'Electrical',
    severity: 'Low',
    description: 'Bedside reading lamp bulb burnt out. Replaced with warm-white 9W LED bulb.',
    blocksRoom: false,
    status: 'Resolved',
    reportedBy: 'Nadine Ashu (Front Desk)',
    assignedTechnician: 'Brice Ngale (HVAC Lead)',
    reportedAt: '2026-10-12 14:10',
    resolvedAt: '2026-10-12 15:30',
    repairCost: 3500
  }
];

export const INITIAL_POS_OPTION_GROUPS: PosOptionGroup[] = [
  {
    id: 'og-swallow',
    name: 'Swallow Side',
    selectionMode: 'multiple',
    required: true,
    allowQuantity: true,
    freeAllowance: 1,
    extraUnitPrice: 500,
    maxTotalQty: 6,
    options: [
      { id: 'opt-water-fufu', name: 'Water Fufu', priceDelta: 0, available: true },
      { id: 'opt-garri', name: 'Garri', priceDelta: 0, available: true }
    ]
  },
  {
    id: 'og-breakfast-extras',
    name: 'Breakfast Extras',
    selectionMode: 'multiple',
    required: false,
    allowQuantity: true,
    freeAllowance: 0,
    extraUnitPrice: 0,
    options: [
      { id: 'opt-fried-eggs', name: 'Fried Eggs', priceDelta: 1000, available: true },
      { id: 'opt-sausage', name: 'Grilled Sausage', priceDelta: 1500, available: true },
      { id: 'opt-bread-roll', name: 'Extra Bread Roll', priceDelta: 100, available: true }
    ]
  }
];

export const INITIAL_POS_ITEMS: PosItem[] = [
  { id: 'pos-1', name: 'Poisson Braisé (Grilled Mackerel & Plantains)', category: 'Meals', price: 6500, available: true, image: createMenuPlaceholderSvg('Meals', 'Poisson Braise') },
  { id: 'pos-2', name: 'Ndolé Royal with Smoked Fish & Prawns', category: 'Meals', price: 7500, available: true, image: createMenuPlaceholderSvg('Meals', 'Ndole Royal') },
  { id: 'pos-13', name: 'Eru', category: 'Meals', price: 5500, available: true, optionGroupIds: ['og-swallow'], image: createMenuPlaceholderSvg('Meals', 'Eru') },
  { id: 'pos-3', name: 'Club Sandwich & French Fries', category: 'Meals', price: 4500, available: true, image: createMenuPlaceholderSvg('Meals', 'Club Sandwich') },
  { id: 'pos-4', name: 'Peppered Beef Soya Skewers (5 pcs)', category: 'Snacks', price: 3500, available: true, image: createMenuPlaceholderSvg('Snacks', 'Beef Soya') },
  { id: 'pos-5', name: 'Continental Buffet Breakfast', category: 'Breakfast', price: 5000, available: true, image: createMenuPlaceholderSvg('Breakfast', 'Continental Buffet') },
  { id: 'pos-14', name: 'Complimentary Bread & Tea', category: 'Breakfast', price: 0, isComplimentary: true, available: true, optionGroupIds: ['og-breakfast-extras'], image: createMenuPlaceholderSvg('Breakfast', 'Bread & Tea') },
  { id: 'pos-6', name: 'Fresh Oku Mountain Arabica Coffee', category: 'Beverages', price: 2000, available: true, image: createMenuPlaceholderSvg('Beverages', 'Oku Coffee') },
  { id: 'pos-7', name: 'Fresh Passion Fruit & Orange Juice (500ml)', category: 'Beverages', price: 2500, available: true, image: createMenuPlaceholderSvg('Beverages', 'Fresh Juice') },
  { id: 'pos-8', name: 'Guinness Foreign Extra Stout (65cl)', category: 'Beverages', price: 1500, available: true, image: createMenuPlaceholderSvg('Beverages', 'Guinness Stout') },
  { id: 'pos-9', name: 'Castel Beer / Beaufort Light (65cl)', category: 'Beverages', price: 1200, available: true, image: createMenuPlaceholderSvg('Beverages', 'Castel Beer') },
  { id: 'pos-10', name: 'Mineral Water Supermont (1.5L)', category: 'Beverages', price: 1000, available: true, image: createMenuPlaceholderSvg('Beverages', 'Mineral Water') },
  { id: 'pos-11', name: 'Executive Laundry & Pressing (Per Item)', category: 'Laundry', price: 2500, available: true, image: createMenuPlaceholderSvg('Laundry', 'Executive Laundry') },
  { id: 'pos-12', name: 'Airport Shuttle Buea ⇄ Douala Int. (One Way)', category: 'Room Amenities', price: 35000, available: true, image: createMenuPlaceholderSvg('Room Amenities', 'Airport Shuttle') }
];

export const STAFF_USERS: StaffUser[] = [
  {
    id: 'usr-1',
    branchId: 'branch-1',
    name: 'Nadine Ashu',
    username: 'frontdesk',
    role: 'front_desk',
    title: 'Front Desk Lead / Clerk',
    email: 'nadine@grandmountainresort.com',
    phone: '+237 677 112 233',
    isActive: true,
    passwordSalt: 'd3m0541740000001',
    passwordHash: '419c437ae8eb5d9a7c822706288d24b8933503e1bc07a70c3d2b911826a3c170',
    avatar: createAvatarPlaceholderSvg('Nadine Ashu', '#10b981'),
    description: 'Front Desk Clerk: Handles guest check-ins, reservations, deposits, key issuance, room matrix, and folios.'
  },
  {
    id: 'usr-2',
    branchId: 'branch-1',
    name: 'Therese Mbi',
    username: 'housekeeping',
    role: 'housekeeping',
    title: 'Head of Housekeeping',
    email: 'therese@grandmountainresort.com',
    phone: '+237 675 443 322',
    isActive: true,
    passwordSalt: 'd3m0541740000001',
    passwordHash: '419c437ae8eb5d9a7c822706288d24b8933503e1bc07a70c3d2b911826a3c170',
    avatar: createAvatarPlaceholderSvg('Therese Mbi', '#f59e0b'),
    description: 'Housekeeping Staff: Simplified mobile interface for room cleaning turnarounds, status flip, and maintenance alerts.'
  },
  {
    id: 'usr-3',
    branchId: 'branch-1',
    name: 'Patrick Mengot',
    username: 'manager',
    role: 'manager',
    title: 'General Manager / Lead Accountant',
    email: 'patrick@grandmountainresort.com',
    phone: '+237 699 887 766',
    isActive: true,
    passwordSalt: 'd3m0541740000001',
    passwordHash: '419c437ae8eb5d9a7c822706288d24b8933503e1bc07a70c3d2b911826a3c170',
    avatar: createAvatarPlaceholderSvg('Patrick Mengot', '#6366f1'),
    description: 'Manager / Accountant: Full operational & financial access, Night Audit, folio voids, room pricing, and hotel config.'
  },
  {
    id: 'usr-4',
    name: 'Dr. Martin Agbor',
    username: 'owner',
    role: 'owner',
    title: 'Property Owner / Investor',
    email: 'm.agbor@grandmountainresort.com',
    phone: '+237 677 990 011',
    isActive: true,
    passwordSalt: 'd3m0541740000001',
    passwordHash: '419c437ae8eb5d9a7c822706288d24b8933503e1bc07a70c3d2b911826a3c170',
    avatar: createAvatarPlaceholderSvg('Martin Agbor', '#c5a059'),
    description: 'Owner (Read-Only Analytics): Remote monitoring of hotel KPIs (RevPAR, ADR, Occupancy %, Cash Flow) across properties.'
  }
];

export const INITIAL_NIGHT_AUDIT_HISTORY: NightAuditReport[] = [
  {
    id: 'na-2026-10-13',
    date: '2026-10-13',
    totalRooms: 19,
    roomsOccupied: 7,
    occupancyRate: 36.8,
    totalRoomRevenue: 345000,
    totalPosRevenue: 49000,
    totalGrossRevenue: 394000,
    adr: 49285,
    revPar: 18157,
    cashCollected: 125000,
    momoCollected: 169000,
    orangeMoneyCollected: 25000,
    cardCollected: 75000,
    expectedCashFloat: 175000,
    actualCashFloat: 175000,
    discrepancy: 0,
    notes: 'Audit balanced with zero discrepancies. All nightly recurring room charges posted to active guest folios.',
    auditedBy: 'Patrick Mengot',
    timestamp: '2026-10-14 03:05'
  },
  {
    id: 'na-2026-10-12',
    date: '2026-10-12',
    totalRooms: 19,
    roomsOccupied: 6,
    occupancyRate: 31.5,
    totalRoomRevenue: 295000,
    totalPosRevenue: 38500,
    totalGrossRevenue: 333500,
    adr: 49166,
    revPar: 15526,
    cashCollected: 90000,
    momoCollected: 143500,
    orangeMoneyCollected: 0,
    cardCollected: 100000,
    expectedCashFloat: 140000,
    actualCashFloat: 140000,
    discrepancy: 0,
    notes: 'Smooth shift rollover. High F&B evening room service demand.',
    auditedBy: 'Patrick Mengot',
    timestamp: '2026-10-13 03:00'
  }
];
