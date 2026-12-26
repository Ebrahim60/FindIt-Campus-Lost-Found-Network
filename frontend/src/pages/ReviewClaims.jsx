import ClaimReviewList from '../components/ClaimReviewList.jsx';

export default function ReviewClaims() {
  return (
    <>
      <div className="page-head"><div><h1>Claims to review</h1><p>People who say a found item you reported is theirs. Check their details before approving.</p></div></div>
      <ClaimReviewList />
    </>
  );
}
