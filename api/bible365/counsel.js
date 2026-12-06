export default async function handler(req,res){
 const method=req.method||'GET',type=String(req.query?.type||'counsel_health');
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
 // No private payload persistence or outbound transport until exact bound runtime is verified.
 if(method==='GET'&&type==='counsel_health'){res.statusCode=200;return res.end(JSON.stringify({success:true,runtimeBound:false,ready:false,mode:'LOCAL_REFLECTION_GUIDE',code:'COUNSEL_SERVER_RUNTIME_NOT_BOUND'}))}
 res.statusCode=503;return res.end(JSON.stringify({success:false,ready:false,error:'COUNSEL_SERVER_RUNTIME_NOT_BOUND'}));
}
