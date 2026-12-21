export async function post(action,data,binary=false) {
  const res=await fetch('/api/shop/'+action,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  if(!res.ok) throw new Error(String(res.status));
  return binary?res.arrayBuffer():res.json();
}
