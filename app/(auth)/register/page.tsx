
import AuthLayout from "../../../components/AuthLayout";
import RegisterForm from "../../../components/RegisterForm";

export default async function RegisterPage() {

    return (
        <AuthLayout mode="register">
            <RegisterForm />
        </AuthLayout>
    );
}
