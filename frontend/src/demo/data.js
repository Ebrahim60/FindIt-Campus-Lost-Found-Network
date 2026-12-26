
export const categories = [
  {CategoryId:1,Name:'Electronics'},{CategoryId:2,Name:'ID & Cards'},{CategoryId:3,Name:'Books & Notes'},{CategoryId:4,Name:'Bags & Accessories'},{CategoryId:5,Name:'Keys & Other'}
];
export const locations = [
  {LocationId:1,Name:'Central Library'},{LocationId:2,Name:'Cafeteria'},{LocationId:3,Name:'Academic Building'},{LocationId:4,Name:'Main Gate'},{LocationId:5,Name:'Auditorium'}
];
export const demoUsers = {
  student:{userId:1,fullName:'Ayesha Rahman',email:'ayesha@campus.edu',studentId:'VU-2301',role:'student'},
  admin:{userId:99,fullName:'FindIt Administrator',email:'admin@campus.edu',studentId:'ADMIN',role:'admin'}
};
export const initialItems = [
 {ItemId:108,Title:'Black wireless headphones',Description:'Over-ear headphones in a matte black case. Small silver mark on the left cup.',ReportType:'Found',CategoryId:1,CategoryName:'Electronics',LocationId:1,LocationName:'Central Library',EventDate:'2026-11-10',Status:'Open',ReporterId:2,ReporterName:'Tanvir Ahmed',CreatedAt:'2026-11-10T09:30:00Z'},
 {ItemId:107,Title:'Blue university ID card',Description:'Student ID card found near the north entrance.',ReportType:'Found',CategoryId:2,CategoryName:'ID & Cards',LocationId:3,LocationName:'Academic Building',EventDate:'2026-11-09',Status:'Claim Pending',ReporterId:2,ReporterName:'Tanvir Ahmed',CreatedAt:'2026-11-09T12:10:00Z'},
 {ItemId:106,Title:'Calculus notebook',Description:'A navy notebook with handwritten calculus notes and a name on the first page.',ReportType:'Lost',CategoryId:3,CategoryName:'Books & Notes',LocationId:2,LocationName:'Cafeteria',EventDate:'2026-11-08',Status:'Open',ReporterId:1,ReporterName:'Ayesha Rahman',CreatedAt:'2026-11-08T08:20:00Z'},
 {ItemId:105,Title:'Silver water bottle',Description:'Insulated bottle with a small mountain sticker.',ReportType:'Found',CategoryId:5,CategoryName:'Keys & Other',LocationId:5,LocationName:'Auditorium',EventDate:'2026-11-07',Status:'Open',ReporterId:3,ReporterName:'Nusrat Jahan',CreatedAt:'2026-11-07T11:00:00Z'},
 {ItemId:104,Title:'Brown leather wallet',Description:'Slim wallet, found beside the cafeteria seating area.',ReportType:'Found',CategoryId:5,CategoryName:'Keys & Other',LocationId:2,LocationName:'Cafeteria',EventDate:'2026-11-06',Status:'Resolved',ReporterId:2,ReporterName:'Tanvir Ahmed',CreatedAt:'2026-11-06T13:00:00Z'},
 {ItemId:103,Title:'USB-C charger',Description:'White 45W charger with a short cable.',ReportType:'Lost',CategoryId:1,CategoryName:'Electronics',LocationId:3,LocationName:'Academic Building',EventDate:'2026-11-05',Status:'Open',ReporterId:1,ReporterName:'Ayesha Rahman',CreatedAt:'2026-11-05T10:00:00Z'},
 {ItemId:102,Title:'Canvas tote bag',Description:'Natural canvas bag with a green botanical print.',ReportType:'Lost',CategoryId:4,CategoryName:'Bags & Accessories',LocationId:4,LocationName:'Main Gate',EventDate:'2026-11-04',Status:'Open',ReporterId:3,ReporterName:'Nusrat Jahan',CreatedAt:'2026-11-04T15:00:00Z'},
 {ItemId:101,Title:'Silver key ring',Description:'Three keys on a simple silver ring.',ReportType:'Found',CategoryId:5,CategoryName:'Keys & Other',LocationId:1,LocationName:'Central Library',EventDate:'2026-11-03',Status:'Open',ReporterId:2,ReporterName:'Tanvir Ahmed',CreatedAt:'2026-11-03T09:00:00Z'}
];
export const initialClaims = [
 {ClaimId:21,ItemId:107,ItemTitle:'Blue university ID card',CategoryName:'ID & Cards',LocationName:'Academic Building',OwnerName:'Tanvir Ahmed',ClaimantId:1,ClaimantName:'Ayesha Rahman',ClaimantStudentId:'VU-2301',Explanation:'The card has my name and student number. I can verify the photo and details.',Status:'Pending',SubmittedAt:'2026-11-10T14:00:00Z',ReviewedAt:null},
 {ClaimId:20,ItemId:104,ItemTitle:'Brown leather wallet',CategoryName:'Keys & Other',LocationName:'Cafeteria',OwnerName:'Tanvir Ahmed',ClaimantId:3,ClaimantName:'Nusrat Jahan',ClaimantStudentId:'VU-2303',Explanation:'There is a small initials mark inside.',Status:'Approved',SubmittedAt:'2026-11-06T16:00:00Z',ReviewedAt:'2026-11-07T09:00:00Z',ReviewerName:'Tanvir Ahmed'}
];
