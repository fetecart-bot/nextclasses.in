export function trialIsExpired(student: {account_kind?:string;access_expires_at?:string|null}, now=Date.now()) {
 if (!['trial','monthly'].includes(student.account_kind || '')) return false;
 const expiry=Date.parse(student.access_expires_at || '');
 return !Number.isFinite(expiry) || expiry<=now;
}

// Tuition access changes never expire separately purchased entrance/yoga courses.
export function tuitionAccessRequired(student: {account_kind?:string;access_expires_at?:string|null}, courseId: string, now=Date.now()) {
 if (!/^course-cbse-class-(?:[5-9]|1[0-2])$/.test(courseId)) return false;
 if (student.account_kind === 'tuition_lifetime') return false;
 if (['trial','monthly'].includes(student.account_kind || '')) return trialIsExpired(student,now);
 // Every existing account must explicitly buy the new lifetime plan.
 return true;
}
