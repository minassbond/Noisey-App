# Security Specification: Sound Prank App

## Data Invariants
1. A user profile cannot be created by another user.
2. A sound event must have a timestamp from the server.
3. A user can only read sound events specifically addressed to them.
4. (Optional but good) A sound can only be sent if a friendship exists between the sender and receiver.

## The "Dirty Dozen" Payloads

1. **Identity Spoofing**: Create a user profile with a different `uid`.
2. **Email Hijacking**: Update another user's email.
3. **Shadow Update**: Add an `isVerifiedUser` field to a user profile.
4. **ID Poisoning**: Use a 2KB string as a `userId`.
5. **Orphaned Friendship**: Create a friendship where the sender is not one of the two users.
6. **Self-Appointed Friendship**: Set a friendship status to `accepted` without the other party's consent.
7. **Sound Spam**: Send a sound with an ancient or future timestamp.
8. **Impersonation**: Send a sound with a `fromUid` that isn't yours.
9. **Eavesdropping**: List sound events for a different user.
10. **State Skipping**: Update a pending friendship directly to `accepted` by the requester.
11. **Resource Exhaustion**: Send a sound with a massive `soundId` string.
12. **Ghost Sound**: Create a sound event pointing to a non-existent user.

## The Test Runner (Conceptual)
Tests will verify:
- `users/{any}`: Only owner can write. Only owner can read private data. All can search by email/name.
- `friendships/{id}`: Only involved users can read. Status can only be changed by the *recipient* of the request.
- `soundEvents/{id}`: Only sender can create. Only recipient can list.
