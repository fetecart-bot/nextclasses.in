/** Indian mobile numbers are account identifiers, not proof of SIM ownership. */
export function mobileNumber(value:unknown):string|null {
 const raw=String(value ?? '').trim();
 if(!/^[+\d\s()-]+$/.test(raw))return null;
 let digits=raw.replace(/\D/g,'');
 if(digits.length===12&&digits.startsWith('91'))digits=digits.slice(2);
 return /^[6-9]\d{9}$/.test(digits)?digits:null;
}
export function loginIdentifier(value:unknown):string {
 const raw=String(value ?? '').trim().toLowerCase();
 return mobileNumber(raw)||raw;
}
