// Bilingual dictionary (English + Tamil) for ValarHub.
export type Lang = "en" | "ta";

export const LANGS: { key: Lang; label: string }[] = [
  { key: "en", label: "English" },
  { key: "ta", label: "தமிழ்" },
];

type Dict = Record<string, { en: string; ta: string }>;

export const dict: Dict = {
  brand: { en: "ValarHub", ta: "வளர்ஹப்" },
  tagline: { en: "Box Turf • Tirunelveli", ta: "பாக்ஸ் டர்ஃப் • திருநெல்வேலி" },
  book_now: { en: "Book Now", ta: "இப்போது பதிவு செய்" },
  book_a_slot: { en: "Book a Slot", ta: "நேரத்தைப் பதிவு செய்" },
  my_bookings: { en: "My Bookings", ta: "எனது பதிவுகள்" },
  owner_login: { en: "Owner", ta: "உரிமையாளர்" },
  staff: { en: "Staff", ta: "பணியாளர்" },
  choose_sport: { en: "Choose sport", ta: "விளையாட்டைத் தேர்ந்தெடு" },
  cricket: { en: "Cricket", ta: "கிரிக்கெட்" },
  football: { en: "Football", ta: "கால்பந்து" },
  choose_date: { en: "Choose date", ta: "தேதியைத் தேர்ந்தெடு" },
  available_slots: { en: "Available slots", ta: "கிடைக்கும் நேரங்கள்" },
  available: { en: "Available", ta: "கிடைக்கும்" },
  booked: { en: "Booked", ta: "பதிவானது" },
  blocked: { en: "Blocked", ta: "தடைசெய்யப்பட்டது" },
  held: { en: "On hold", ta: "தற்காலிகமாக" },
  selected: { en: "Selected", ta: "தேர்ந்தெடுக்கப்பட்டது" },
  no_slots: { en: "No slots available for this day.", ta: "இந்நாளில் நேரம் இல்லை." },
  continue: { en: "Continue", ta: "தொடரவும்" },
  your_details: { en: "Your details", ta: "உங்கள் விவரங்கள்" },
  name: { en: "Name", ta: "பெயர்" },
  phone: { en: "Mobile number", ta: "மொபைல் எண்" },
  send_otp: { en: "Send OTP", ta: "OTP அனுப்பு" },
  enter_otp: { en: "Enter OTP", ta: "OTP உள்ளிடவும்" },
  verify: { en: "Verify", ta: "சரிபார்" },
  verified: { en: "Verified", ta: "சரிபார்க்கப்பட்டது" },
  payment: { en: "Payment", ta: "கட்டணம்" },
  pay_full: { en: "Pay full amount", ta: "முழுத் தொகையைச் செலுத்து" },
  pay_advance: { en: "Pay advance", ta: "முன்பணம் செலுத்து" },
  pay_at_venue: { en: "Pay at venue", ta: "மைதானத்தில் செலுத்து" },
  balance_due: { en: "Balance due at venue", ta: "மீதி மைதானத்தில்" },
  total: { en: "Total", ta: "மொத்தம்" },
  advance: { en: "Advance", ta: "முன்பணம்" },
  pay_now: { en: "Pay now", ta: "இப்போது செலுத்து" },
  confirm_booking: { en: "Confirm booking", ta: "பதிவை உறுதிசெய்" },
  booking_confirmed: { en: "Booking confirmed!", ta: "பதிவு உறுதியானது!" },
  booking_ref: { en: "Booking reference", ta: "பதிவு எண்" },
  date: { en: "Date", ta: "தேதி" },
  time: { en: "Time", ta: "நேரம்" },
  sport: { en: "Sport", ta: "விளையாட்டு" },
  amount: { en: "Amount", ta: "தொகை" },
  paid: { en: "Paid", ta: "செலுத்தப்பட்டது" },
  status: { en: "Status", ta: "நிலை" },
  share_whatsapp: { en: "Share on WhatsApp", ta: "வாட்ஸ்அப்பில் பகிர்" },
  directions: { en: "Get directions", ta: "வழி காட்டு" },
  view_bookings: { en: "View my bookings", ta: "எனது பதிவுகளைக் காண்" },
  lookup_phone: { en: "Enter your mobile number to view bookings", ta: "பதிவுகளைக் காண மொபைல் எண்ணை உள்ளிடவும்" },
  search: { en: "Search", ta: "தேடு" },
  cancel: { en: "Cancel", ta: "ரத்து செய்" },
  cancelled: { en: "Cancelled", ta: "ரத்தானது" },
  reschedule: { en: "Reschedule", ta: "மறுஅட்டவணை" },
  facilities: { en: "Facilities", ta: "வசதிகள்" },
  contact: { en: "Contact", ta: "தொடர்பு" },
  hours: { en: "6 AM – 9 PM daily", ta: "தினமும் காலை 6 – இரவு 9" },
  per_hour: { en: "per hour", ta: "ஒரு மணி நேரம்" },
  loading: { en: "Loading…", ta: "ஏற்றுகிறது…" },
  back: { en: "Back", ta: "பின்" },
  powered_by: { en: "Powered by ValarHub", ta: "வளர்ஹப் வழங்குகிறது" },
  slot_taken: { en: "That slot was just taken. Please pick another.", ta: "அந்த நேரம் பதிவாகிவிட்டது. வேறு தேர்ந்தெடுக்கவும்." },
  hold_expired: { en: "Your hold expired. Please select the slot again.", ta: "உங்கள் நேரம் காலாவதியானது. மீண்டும் தேர்ந்தெடுக்கவும்." },
  select_slot_first: { en: "Please select a slot first.", ta: "முதலில் ஒரு நேரத்தைத் தேர்ந்தெடுக்கவும்." },
  otp_sent: { en: "OTP sent (demo code shown below)", ta: "OTP அனுப்பப்பட்டது (டெமோ குறியீடு கீழே)" },
  invalid_otp: { en: "Invalid OTP. Try again.", ta: "தவறான OTP. மீண்டும் முயற்சிக்கவும்." },
  facility_floodlights: { en: "Floodlights", ta: "மின் விளக்குகள்" },
  facility_parking: { en: "Parking", ta: "வாகன நிறுத்தம்" },
  facility_washroom: { en: "Washrooms", ta: "கழிவறைகள்" },
  facility_equipment: { en: "Equipment", ta: "உபகரணங்கள்" },
  facility_seating: { en: "Seating", ta: "இருக்கை" },
  facility_water: { en: "Drinking water", ta: "குடிநீர்" },
};

export function t(lang: Lang, key: keyof typeof dict): string {
  const entry = dict[key as string];
  if (!entry) return key as string;
  return entry[lang] ?? entry.en;
}

export function sportLabel(lang: Lang, sport: string): string {
  if (sport === "CRICKET") return t(lang, "cricket");
  if (sport === "FOOTBALL") return t(lang, "football");
  return sport;
}
